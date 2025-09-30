const cds = require('@sap/cds');
const { getConnection } = require('./DBConn');
const { errors } = require('@sap/xssec');
const axios = require("axios");


const checkDuplicateSupplier = async (GST_NO, VENDOR_ORGANISATION_NAME, Pannumber) => {
    try {
        console.log('duplicateCheck Run-->>', GST_NO, VENDOR_ORGANISATION_NAME, Pannumber)
        let ConnERP = await cds.connect.to('ERP');

        const url = `/ZINT_SUPPLIER_PORTAL_SRV/SupplierSet(SupplierOrgName='${encodeURIComponent(VENDOR_ORGANISATION_NAME)}',PanNumber='${encodeURIComponent(Pannumber)}',GstinNumber='${GST_NO}')?$format=json`;
        const options = {
            headers: {
                "Content-Type": "application/json",
                "sap-client": "120"
            }
        };
        const response = await ConnERP.send('GET', url, options);
        const data = response.d;
        console.log(data.Partner, '<<<<<duplicateCheck-partner')
        return data.Partner;
        // return data.length > 0 ? data : null;
    } catch (error) {
        if (error.reason.response.status === 400) {
            console.log('No record found for the given input');
            return 'X'; // No matching record found, proceed with insertion
        } else {
            console.error('Error checking duplicate supplier:', error);
            throw error;
        }
    }
};

const updateRequestInfoWithVendorCode = async (REQUEST_NO, SAP_VENDOR_CODE) => {
    // let client;
    try {
        const { database } = await getConnection();
        const reqInfoCollection = database.collection('REQUEST_INFO');
        const result = await reqInfoCollection.updateOne(
            { REQUEST_NO: REQUEST_NO },
            { $set: { SAP_VENDOR_CODE: SAP_VENDOR_CODE } }
        );

        if (result.modifiedCount > 0) {
            console.log(`Successfully updated REQUEST_INFO with REQUEST_NO ${REQUEST_NO} and SAP_VENDOR_CODE ${SAP_VENDOR_CODE}`);
        } else {
            console.log(`No records found with REQUEST_NO ${REQUEST_NO} to update`);
        }
    } catch (error) {
        console.error(`Error updating REQUEST_INFO with REQUEST_NO ${REQUEST_NO} and SAP_VENDOR_CODE ${SAP_VENDOR_CODE}:`, error);
        throw error;
    } finally {
        // if (client) {
        //     client.close();
        // }
    }
};

const createSupplierInS4HANA = async (REQUEST_NO) => {
    const { database } = await getConnection();
    const reqInfoCollection = database.collection('REQUEST_INFO');
    const reqContactCollection = database.collection('REG_CONTACTS');
    const reqBankCollection = database.collection('REG_BANKS');
    const reqAddressCollection = database.collection('REG_ADDRESS');

    const requestInfo = await reqInfoCollection.findOne({ REQUEST_NO });
    if (!requestInfo) {
        throw { "message": `Request with REQUEST_NO ${REQUEST_NO} not found.` }
    }

    const reqContact = await reqContactCollection.findOne({ REQUEST_NO });
    const reqAddresses = await reqAddressCollection.find({ REQUEST_NO }).toArray();
    const reqBanks = await reqBankCollection.find({ REQUEST_NO }).toArray();


    //Map may vendor have mutiple address and bank so 
    const addressArray = reqAddresses.map(addr => ({
        Country: "IN",
        HouseNumber: addr.STREET || "",
        StreetName: addr.STREET1 || "",
        StreetPrefixName: addr.STREET2 || "",
        StreetSuffixName: addr.STREET3 || "",
        HomeCityName: addr.STREET4 || "",
        PostalCode: addr.POSTAL_CODE || "",
        CityName: addr.CITY || "",
        Region: "10",
        Language: "EN",
        to_MobilePhoneNumber: {
            results: [
                {
                    PhoneNumber: reqContact?.MOBILE_NO || "",
                    IsDefaultPhoneNumber: true
                }
            ]
        },
        to_PhoneNumber: {
            results: [
                {
                    PhoneNumber: reqContact?.CONTACT_NO || "",
                    IsDefaultPhoneNumber: false
                }
            ]
        },
        to_EmailAddress: {
            results: [
                {
                    EmailAddress: requestInfo.REGISTERED_ID,
                    IsDefaultEmailAddress: true
                }
            ]
        },
        to_URLAddress: {
            results: [
                {
                    WebsiteURL: requestInfo.WEBSITE || "",
                    IsDefaultURLAddress: true
                }
            ]
        }
    }));

    const bankResults = reqBanks.map(bank => ({
        BankCountryKey: bank.COUNTRY || "IN", // fallback to "IN"
        BankNumber: "123456",                 // still hardcoded
        BankAccount: bank.ACCOUNT_NO,
        IBAN: bank.IBAN_NUMBER || "",         // optional fallback
        BankAccountHolderName: bank.BENEFICIARY,
        BankAccountName: bank.BANK_NAME
    }));

    const payload = {
        BusinessPartnerGrouping: "0001",
        BusinessPartnerCategory: "2",
        OrganizationBPName1: requestInfo.VENDOR_NAME1,  //VENDOR NAME 
        OrganizationBPName2: requestInfo.VENDOR_NAME2,   //Name 2 we will add that field in custom form field
        OrganizationBPName3: "",
        OrganizationBPName4: "",
        SearchTerm1: "DEMOSEARCH",
        AuthorizationGroup: "0001",
        LegalForm: "01",
        OrganizationFoundationDate: "/Date(1672531200000)/",      // "2023-01-01"
        OrganizationLiquidationDate: "/Date(253402300799000)/",   // "9999-12-31"
        BusinessPartnerType: "0001",
        BusinessPartnerIsBlocked: false,
        to_BusinessPartnerAddress: addressArray, //Address Data
        //Role business partner 
        to_BusinessPartnerRole: [
            {
                BusinessPartnerRole: "FLVN00", // Vendor (Financial)
                ValidFrom: "/Date(1672531200000+0000)/",
                ValidTo: "/Date(253402300799000+0000)/"
            },
            {
                BusinessPartnerRole: "FLVN01", // Vendor (Purchasing)
                ValidFrom: "/Date(1672531200000+0000)/",
                ValidTo: "/Date(253402300799000+0000)/"
            }
        ],

        to_Supplier: {
            PaymentIsBlockedForSupplier: false,
            PostingIsBlocked: false,
            PurchasingIsBlocked: false,
            DeletionIndicator: false,
            IsNaturalPerson: "",
            to_SupplierCompany: [
                {
                    CompanyCode: requestInfo.COMPANY_CODE,
                    ReconciliationAccount: "100999",
                    PaymentIsToBeSentByEDI: false,
                    SupplierAccountNote: "Hardcoded Note",
                    IsToBeCheckedForDuplicates: false,
                    DeletionIndicator: false,
                    SupplierIsBlockedForPosting: false,
                    IsToBeLocallyProcessed: false,
                    ItemIsToBePaidSeparately: false,
                    ClearCustomerSupplier: false
                }
            ]
        },

        to_BusinessPartnerBank: bankResults


        // to_BusinessPartnerIsBank: {   //not present in standard API metadata thats why showing error.
        //     results: [
        //         {

        //             BankKey: "123456",              // Bank Key (optional, can be null)
        //             BankCountry: "IN",              // Bank Country (optional, can be null)

        //         }
        //     ]
        // }

    };


    // const s4 = await cds.connect.to('AIRDIT_HANA_S4P_CC');
    // const result = await s4.send('POST', '/sap/opu/odata/SAP/API_BUSINESS_PARTNER/A_BusinessPartner', {
    //   data: payload
    // });

    //for checking
    const s4Url = "http://103.194.234.17:8010/sap/opu/odata/SAP/API_BUSINESS_PARTNER/A_BusinessPartner";
    const username = "BHABANI0366";
    const password = "Bhabani0366";

    try {
        // --- 3. Get CSRF token first ---
        const csrfResp = await axios.get(s4Url, {
            auth: { username, password },
            headers: {
                "x-csrf-token": "fetch",
                "Accept": "application/json"
            }
        });
        const csrfToken = csrfResp.headers["x-csrf-token"];
        const cookies = csrfResp.headers["set-cookie"];


        const postResp = await axios.post(
            s4Url,
            payload,
            {
                auth: { username, password },
                headers: {
                    "x-csrf-token": csrfToken,
                    "cookie": cookies,
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                }
            }
        );




        const vendorCode = postResp.data && postResp.data.d && postResp.data.d.BusinessPartner;
        const updateVendorCodeInDb = await updateRequestInfoWithVendorCode(REQUEST_NO, vendorCode)
        var odatares = { "Partner": vendorCode }
        return odatares

    } catch (error) {
        const sapMsg = error?.response?.data?.error?.message?.value;
        throw { "message": 'Error creating supplier in S/4HANA : Error ->> ' + sapMsg };
    }

};



module.exports = {
    checkDuplicateSupplier,
    createSupplierInS4HANA,
    // _CSRFToken
};

