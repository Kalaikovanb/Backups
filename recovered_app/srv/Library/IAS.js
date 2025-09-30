const cds = require("@sap/cds");
const { MongoClient } = require("mongodb");
const dbClass = require("sap-hdbext-promisfied")
const { getConnection } = require('./DBConn');
const hdbext = require("@sap/hdbext")
const DBConn = require('./DBConn')
module.exports = {
    getIASUser: async function () {
        try {
            var IASConnection = await cds.connect.to('IAS_DEST');
            var IASresult = await IASConnection.send('GET', '/Users', '', { "Accept": "*/*", "Content-Type": "application/scim+json", "DataServiceVersion": "2.0" });

            var lv_total_record = IASresult.totalResults;
            //var lv_total_record = '200'; 
            var request_count = lv_total_record / 100;
            request_count = Math.floor(request_count);
            request_count = request_count + 2;
            var output = {
                records:[]
            };
            console.log(output,'-----')

            for (var k = 1; k < request_count; k++) {
                if (k === 1) {
                    var lv_start_Index = 0;
                } else {
                    lv_start_Index = k - 1;
                    lv_start_Index = lv_start_Index * 100;
                    lv_start_Index = lv_start_Index + 1;
                }

                var sequence = "startIndex=" + lv_start_Index;
                var IAS_RES_INIT = await IASConnection.send('GET', '/Users?' + sequence, '', { "Accept": "*/*", "Content-Type": "application/scim+json", "DataServiceVersion": "2.0" });
                IAS_RES_INIT = JSON.stringify(IAS_RES_INIT);
                IAS_RES_INIT = IAS_RES_INIT.replace("urn:ietf:params:scim:schemas:core:2.0:User", "extensionsapUser");
                IAS_RES_INIT = JSON.parse(IAS_RES_INIT);
                var Resources = IAS_RES_INIT.Resources;

                for (var i = 0; i < Resources.length; i++) {
                    var emails = Resources[i].emails;
                    for (var j = 0; j < emails.length; j++) {
                        if (emails[j].primary === true) {
                            var mail = emails[j].value;
                        }
                    }
                    if (Resources[i].active === true) {
                        var userStatus = 'active';
                    } else {
                        userStatus = 'inactive';
                    }
                    var lastname = Resources[i].name.givenName;
                    if (lastname === null || lastname === undefined) {
                        lastname = ".";
                    }

                    var str = Resources[i];
                    str = JSON.stringify(str);
                    str = str.replace("urn:ietf:params:scim:schemas:extension:sap:2.0:User", "extensionsapUser");
                    str = str.replace("urn:ietf:params:scim:schemas:extension:sap:2.0:User", "extensionsapUser");
                    str = str.replace("urn:ietf:params:scim:schemas:extension:enterprise:2.0:User", "extensionorgUser");
                    str = str.replace("urn:ietf:params:scim:schemas:extension:enterprise:2.0:User", "extensionorgUser");
                    var JsonData = JSON.parse(str);
                    var mobileNo = "";

                    if (JsonData.hasOwnProperty('phoneNumbers')) {
                        mobileNo = JsonData.phoneNumbers[0].value;
                    }

                    if (JsonData.extensionorgUser === undefined) {
                        var company = 'null';
                        var employeeNumber = 'null';
                    } else {
                        if (JsonData.extensionorgUser.organization === '' || JsonData.extensionorgUser.organization === undefined
                            || JsonData.extensionorgUser.organization === null) {
                            JsonData.extensionorgUser.organization = 'null';
                        } else {
                            company = JsonData.extensionorgUser.organization;
                        }
                        if (JsonData.extensionorgUser.employeeNumber === '' || JsonData.extensionorgUser.employeeNumber === undefined
                            || JsonData.extensionorgUser.employeeNumber === null) {
                            employeeNumber = 'null';
                        } else {
                            employeeNumber = JsonData.extensionorgUser.employeeNumber;
                        }
                    }
                    if (company === undefined) {
                        company = 'null';
                    }
                    var myJson = {
                        "USER_ID": JsonData.extensionsapUser.userId,
                        "STATUS": userStatus,
                        "LOGIN": Resources[i].userName,
                        "EMAIL": mail,
                        "FIRST_NAME": Resources[i].name.familyName,
                        "LAST_NAME": lastname,
                        "COMPANY_CODE": company,
                        "EMP_NO": employeeNumber,
                        "MOBILE_NO": mobileNo
                    };
                    output.records.push(myJson);
                    mail = null;
                    myJson = null;
                    userStatus = null;
                } 


            } 

       
         // MongoDB connection and insertion
         const mongoDBConnectionURI = "mongodb+srv://Vaibhav:D7tY3V0VTWi5Am0w@aisp.smrk0zv.mongodb.net/";
         const client = new MongoClient(mongoDBConnectionURI, { useNewUrlParser: true, useUnifiedTopology: true });

         try {
             await client.connect();
             const database = client.db('VendorPortal-Airdit');
             const collection = database.collection('IASUsers');

             if (output.records.length > 0) {
                 await collection.insertMany(output.records);
                 console.log('Data inserted successfully');
             }
         } finally {
            //  await client.close();
         }

     } catch (error) {
         throw error;
     }

        return IASresult;
    },
    // ---call this function to create suppplier in IAS
    CreateSupplierIAS: async function (VendoCode, Name, Email) {

        var givenName = Name.substring(0, 40);

        if (Name.length > 40) { givenName = Name.substring(40, Name.length); }
        var Payload = {
            "schemas": [
                "urn:ietf:params:scim:schemas:core:2.0:User",
                "urn:ietf:params:scim:schemas:extension:sap:2.0:User",
                "urn:sap:cloud:scim:schemas:extension:custom:2.0:User"],
            "userName": VendoCode,
            "name": {
                "familyName": Name.substring(0, 40) || "",
                "givenName": givenName,
                "honorificPrefix": "Mr."
            },
            "displayName": Name,
            "userType": "Partner",
            "active": true,
            "emails": [
                { "value": Email }
            ],
            "urn:ietf:params:scim:schemas:extension:sap:2.0:User": {
                "sendMail": true,
            },
                "urn:sap:cloud:scim:schemas:extension:custom:2.0:User": {
                    "attributes": [
                        {
                            "name": "customAttribute1",
                            "value": "Vendor"
                        }
                    ]
                }
        
        };
        var IASResp = await this.CreateUserIAS(Payload);
        return IASResp;
    },
    CreateUserIAS: async function (Payload) {
        try {
            var IASConnection = await cds.connect.to('IAS_DEST');
            var IASPostResult = await IASConnection.send('POST', '/Users', Payload,
                { "Accept": "*/*", "Content-Type": "application/scim+json", "DataServiceVersion": "2.0" });

            var oIASResponse = {
                status: '201',
                body: IASPostResult ? IASPostResult : null,
                headers: IASPostResult ? IASPostResult : null
            };

            var iStatus = 201;
            var sRemark = "Success";
            var sStatus = "X";
            var sUSER_ID = oIASResponse.body["urn:ietf:params:scim:schemas:extension:sap:2.0:User"].userId;
            var oResponseObj = {
                "USER_ID": sUSER_ID,
                "DISPLAYNAME": Payload.displayName,
                "ID": oIASResponse.body.id,
                "VENDORCODE": Payload.userName,
                "REMARK": sRemark,
                "PAYLOAD": Payload,
                "STATUS": sStatus,
                "STATUS_CODE": iStatus,
                "adminType": "Vendor"
            };
     //here we have to store ResponseObject in MOngoDB

     console.log(oResponseObj,'------success')

            const { client, database } = await getConnection();
            const collection = database.collection('IASResponseobject');
            await collection.insertOne(oResponseObj);
            console.log('Response object inserted successfully');


            return oResponseObj;

       


        } catch (error) {
            var oResponseObj = {
                "USER_ID": "",
                "DISPLAYNAME": await Payload.displayName,
                "ID": "",
                "VENDORCODE": await Payload.userName,
                "PAYLOAD": await Payload,
                "REMARK": "Failed-" + await error.reason.response.body.detail,
                "STATUS": "",
                "STATUS_CODE": await error.reason.response.body.status,
                "adminType": "Vendor"
            };

            console.log(oResponseObj,'------Error')
            const { client, database } = await getConnection();
            const collection = database.collection('IASResponseobject');
            await collection.insertOne(oResponseObj);
            console.log('Response object inserted successfully');

            return oResponseObj
        }
    }

}