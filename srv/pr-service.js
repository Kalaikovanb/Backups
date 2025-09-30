const cds = require("@sap/cds"); var mailer = require("nodemailer");
const { MongoClient } = require('mongodb');
const dbHandler = require('./Generic/genericFile');
const conn = 'mongodb+srv://azure:omJdbFpGU5RJBqQm@cluster1.qbami.mongodb.net/?retryWrites=true&w=majority&appName=Cluster1'
let mongoDb;
async function initMongo() {
    const uri = process.env.MONGO_URI || conn;
    const client = new MongoClient(uri, { useNewUrlParser: true, useUnifiedTopology: true });

    await client.connect();
    console.log("MongoDB connected!");

    // Choose database
    mongoDb = client.db('AISP');
}
module.exports = cds.service.impl(async function () {
    // connect MongoDB
    await initMongo();
    const prCollection = mongoDb.collection('PurchaseRequest');
    const extservice = await cds.connect.to("ZC_AISP_VALUEHELP_BND");

    this.on('READ', "purchaseRequests", async (req, next) => {
        console.log("wrljg");

        try {
            const users = await dbHandler.read("PurchaseRequest", req);
            return users;
        } catch (err) {
            req.error(500, err.message);
        }
    })
    async function checkRole(req, allowedRoles = []) {
        const userRoles = req.user?.roles || {};
        const hasRole = allowedRoles.some(role => userRoles[role]);
        if (!hasRole) {
            req.reject(401, "Unauthorized: Role not allowed");
        }
        return true;
    }

    this.on('READ', "UserAttributes", async (req, next) => {
        console.log("User info:", req.user);
        await checkRole(req, ['approver', 'requestor', 'reviewer']);
        return {
            user: req.user?.id || null,
            roles: req.user?.roles || {}
        };
    })



    // -------------------- DELETE --------------------
    this.on('DELETE', 'purchaseRequests', async (req) => {
        const { RequestNo, ID } = req.data;
        if (!RequestNo) return req.reject(400, "RequestNo is required for delete");

        if (ID) {
            // --- Delete a single item ---
            const doc = await prCollection.findOne({ RequestNo });
            if (!doc) return req.reject(404, "PurchaseRequest not found");

            if (!doc.to_Items || !Array.isArray(doc.to_Items)) return req.reject(404, "No items found in this request");

            const updatedItems = doc.to_Items.filter(item => item.ID !== ID);

            // Update the document with remaining items
            await prCollection.updateOne(
                { RequestNo },
                { $set: { to_Items: updatedItems } }
            );

            return { RequestNo, deletedItemID: ID, remainingItemsCount: updatedItems.length };
        } else {
            // --- Delete the whole PurchaseRequest ---
            const result = await prCollection.deleteOne({ RequestNo });
            if (result.deletedCount === 0) return req.reject(404, "PurchaseRequest not found");

            return { RequestNo, deleted: true };
        }
    });

    this.on('CREATE', 'purchaseRequests', async (req) => {
        console.log("kjfnvjn");

        const payload = req.data;
        payload['RequestDate'] = new Date().toISOString();

        // --- 1️⃣ Auto-generate RequestNo like "10001", "10002" ---

        const lastDoc = await prCollection
            .find({})
            .sort({ RequestNo: -1 })   // Sort descending
            .limit(1)
            .toArray();

        payload.RequestNo = lastDoc.length > 0
            ? (parseInt(lastDoc[0].RequestNo) + 1).toString()
            : '10001';

        // --- 2️⃣ Assign UUID for each item ---
        if (payload.to_Items && Array.isArray(payload.to_Items)) {
            payload.to_Items = payload.to_Items.map((item, index) => ({
                ...item,
                ID: item.ID || uuidv4(),
                ItemNo: item.ItemNo || index + 1, // optional sequential item number
                RequestNo: payload.RequestNo
            }));
        }

        const result = await prCollection.insertOne(payload);
        console.log('Inserted PurchaseRequest:', result);

        return payload;
    });

    this.on('CREATE', 'purchaseRequests/to_Items', async (req) => {
        const payload = req.data;
        payload.RequestDate = new Date().toISOString();

        // 1) Ensure RequestNo
        if (!payload.RequestNo) {
            const lastDoc = await prCollection.find({})
                .sort({ RequestNo: -1 })
                .limit(1).toArray();
            payload.RequestNo = lastDoc.length ? (parseInt(lastDoc[0].RequestNo) + 1).toString() : '10001';
        }

        // 2) Normalize incoming items
        const incomingItems = Array.isArray(payload) ? payload : [payload];
        console.log(incomingItems);

        if (incomingItems.length === 0) {
            return { ok: true, RequestNo: payload.RequestNo, message: 'No items provided.' };
        }

        // 3) Fetch existing doc and current items for this RequestNo
        const doc = await prCollection.findOne({ RequestNo: payload.RequestNo }, { projection: { to_Items: 1 } });
        const existing = doc?.to_Items || [];
        const existingNos = new Set(existing.map(i => i.ItemNo));

        // Helper: next ItemNo if missing
        const nextItemNoStart = existing.reduce((m, i) => Math.max(m, Number(i.ItemNo) || 0), 0);

        // 4) Prepare updates:
        //    - For items with same ItemNo -> update that array element (positional $)
        //    - For new ItemNos (or no ItemNo) -> push with $each
        let nextCounter = nextItemNoStart;
        const updates = [];     // per-item updateOne ops for existing ItemNos
        const newItems = [];    // batch push

        for (let raw of incomingItems) {
            const item = { ...raw };

            // Assign/normalize ItemNo
            if (!item.ItemNo) {
                nextCounter += 1;
                item.ItemNo = nextCounter; // sequential
            }

            // Assign ID (keep existing one if present)
            item.ID = item.ID || uuidv4();
            // Keep a copy of RequestNo inside each item (if you want that redundancy)
            item.RequestNo = payload.RequestNo;

            if (existingNos.has(item.ItemNo)) {
                // Merge with existing item (optional): preserve fields not sent in payload
                // Fetch the current version for this ItemNo to merge conservatively
                const current = existing.find(x => x.ItemNo === item.ItemNo) || {};
                const merged = { ...current, ...item }; // payload fields win

                // Per-item positional update
                updates.push({
                    updateOne: {
                        filter: { RequestNo: payload.RequestNo, 'to_Items.ItemNo': item.ItemNo },
                        update: { $set: { 'to_Items.$': merged } },
                    }
                });
            } else {
                newItems.push(item);
            }
        }

        // 5) Run everything efficiently with bulkWrite
        const bulkOps = [...updates];

        if (newItems.length > 0) {
            // Single push with $each for all new items; upsert in case doc doesn’t exist yet
            bulkOps.push({
                updateOne: {
                    filter: { RequestNo: payload.RequestNo },
                    update: {
                        $setOnInsert: { RequestNo: payload.RequestNo, RequestDate: payload.RequestDate },
                        $push: { to_Items: { $each: newItems } },
                    },
                    upsert: true,
                }
            });
        }

        if (bulkOps.length === 0) {
            return { ok: true, RequestNo: payload.RequestNo, message: 'Nothing to update.' };
        }

        const result = await prCollection.bulkWrite(bulkOps, { ordered: false });

        console.log('PurchaseRequest upsert result:', result);
        return { ok: true, RequestNo: payload.RequestNo, updated: updates.length, inserted: newItems.length };
    });


    // -------------------- UPDATE --------------------
    // this.on('PUT', 'purchaseRequests', async (req) => {
    //     console.log("Came in");

    //     const { RequestNo, ...payload } = req.data;
    //     if (!RequestNo) return req.reject(400, "RequestNo is required");

    //     await prCollection.deleteOne({ RequestNo });


    //     payload.RequestNo = RequestNo;
    //     if (payload.to_Items && Array.isArray(payload.to_Items)) {
    //         payload.to_Items = payload.to_Items.map((item, index) => ({
    //             ...item,
    //             ID: item.ID || uuidv4(),
    //             ItemNo: item.ItemNo || index + 1, // optional sequential item number
    //             RequestNo: payload.RequestNo
    //         }));
    //     }

    //     const result = await prCollection.insertOne(payload);
    //     console.log('Inserted PurchaseRequest:', result);
    //     return {RequestNo};
    // });

    // this.on('PUT', 'purchaseRequests', async (req) => {
    //     console.log("Came in");

    //     const { RequestNo, ...payload } = req.data;
    //     if (!RequestNo) return req.reject(400, "RequestNo is required");

    //     const result = await prCollection.updateOne(
    //         { RequestNo },           // filter
    //         { $set: payload },       // update fields
    //         { upsert: true }         // create if not exists
    //     );

    //     console.log('Updated PurchaseRequest:', result);
    //     return { RequestNo };
    // });
    this.on('PUT', 'purchaseRequests', async (req) => {

        try {
            console.log("Came in PUT handler");  // Debug: will confirm request hits here

            const { RequestNo, ...payload } = req.data;
            if (!RequestNo) return req.reject(400, "RequestNo is required");

            // Prepare items
            if (payload.to_Items && Array.isArray(payload.to_Items)) {
                payload.to_Items = payload.to_Items.map((item, index) => ({
                    ...item,
                    ID: item.ID || uuidv4(),
                    ItemNo: item.ItemNo || index + 1,
                    RequestNo
                }));
            }

            // Update existing PR or insert if it does not exist
            const result = await prCollection.updateOne(
                { RequestNo },
                { $set: payload },
                { upsert: true }
            );

            console.log("MongoDB update result:", result);
            return { RequestNo };
        } catch (err) {
            console.error(err);
            return req.reject(500, "Internal Server Error");
        }
    });

    this.on('UPDATE', 'purchaseRequests', async (req) => {

        try {
            console.log("Came in PUT handler");  // Debug: will confirm request hits here

            const { RequestNo, ...payload } = req.data;
            if (!RequestNo) return req.reject(400, "RequestNo is required");

            // Prepare items
            if (payload.to_Items && Array.isArray(payload.to_Items)) {
                payload.to_Items = payload.to_Items.map((item, index) => ({
                    ...item,
                    ID: item.ID || uuidv4(),
                    ItemNo: item.ItemNo || index + 1,
                    RequestNo
                }));
            }

            // Update existing PR or insert if it does not exist
            const result = await prCollection.updateOne(
                { RequestNo },
                { $set: payload },
                { upsert: true }
            );

            console.log("MongoDB update result:", result);
            return { RequestNo };
        } catch (err) {
            console.error(err);
            return req.reject(500, "Internal Server Error");
        }
    });








    this.on('READ', "StorageLocs", async (req) => {
        const result = await extservice.run(req.query);
        return result;
    });


    this.on('READ', "Statuses", async (req) => {
        const result = await mongoDb.collection('Status').find({}).toArray();
        return result;
    });


    this.on('READ', "Plants", async (req) => {
        const result = await extservice.run(req.query);
        return result;
    });



    this.on('READ', "UOMs", async (req) => {
        const result = await extservice.run(req.query);
        return result;
    });

    this.on('READ', "AccountAssignments", async (req) => {
        const result = await extservice.run(req.query);
        return result;
    });

    this.on('READ', "PRTypes", async (req) => {
        console.log("wrebgrh");

        const result = await extservice.run(req.query);
        return result;
    });

    this.on('READ', "PurchaseOrgs", async (req) => {
        const result = await extservice.run(req.query);
        return result;
    });


    this.on('READ', "PurchaseGroups", async (req) => {
        const result = await extservice.run(req.query);
        return result;
    });

    this.on('READ', "Materials", async (req) => {
        const result = await extservice.run(req.query);
        return result;
    });

    this.on('updateStatus', async (req) => {

        let { RequestNo, Status, PurchaseGroupNo,
            Description, ...extra } = req.data;
        console.log(RequestNo);

        if (PurchaseGroupNo || Description) {
            extra['PurchaseGroup'] = [{
                PurchaseGroupNo,
                Description
            }];
        }

        if (!RequestNo) {
            return req.reject(404, "PurchaseRequest not found");
        }

        if (Status == 'Approved') {
            await prCollection.findOneAndUpdate(
                { RequestNo },
                { $set: { Status: "Approved", Approver: req.user.id, ...extra } },
                { returnDocument: 'after' }
            );



            let datas = {
                "PurchaseRequisition": "",
                "PurchaseRequisitionType": "NB",
                "PurReqnDescription": "",
                "SourceDetermination": false,
                "PurReqnDoOnlyValidation": false,
                "to_PurchaseReqnItem": {
                    "results": [
                        {
                            "PurchaseRequisition": "",
                            "PurchaseRequisitionItem": "10",
                            "PurchasingDocument": "",
                            "PurchasingDocumentItem": "0",
                            "PurReqnReleaseStatus": "02",
                            "PurchaseRequisitionType": "NB",
                            "PurchasingDocumentSubtype": "",
                            "PurchasingDocumentItemCategory": "0",
                            "PurchaseRequisitionItemText": "clutch plate",
                            "AccountAssignmentCategory": "",
                            "Material": "101000000000000020",
                            "MaterialGroup": "001",
                            "PurchasingDocumentCategory": "B",
                            "RequestedQuantity": "1",
                            "BaseUnit": "PC",
                            "PurchaseRequisitionPrice": "1000.00",
                            "PurReqnPriceQuantity": "1",
                            "MaterialGoodsReceiptDuration": "0",
                            "ReleaseCode": "",
                            "PurchasingOrganization": "",
                            "PurchasingGroup": "P02",
                            "Plant": "1000",
                            "CompanyCode": "1000",
                            "SourceOfSupplyIsAssigned": false,
                            "SupplyingPlant": "",
                            "OrderedQuantity": "0",
                            "ProcessingStatus": "N",
                            "ExternalApprovalStatus": "",
                            "PurchasingInfoRecord": "",
                            "Supplier": "",
                            "IsDeleted": "",
                            "FixedSupplier": "",
                            "RequisitionerName": "",
                            "CreatedByUser": "AIRDIT",
                            "DeliveryAddressID": "23727",
                            "ManualDeliveryAddressID": "",
                            "PurReqnItemCurrency": "INR",
                            "MaterialPlannedDeliveryDurn": "0",
                            "DelivDateCategory": "1",
                            "MultipleAcctAssgmtDistribution": "",
                            "StorageLocation": "0001",
                            "PurReqnSSPRequestor": "",
                            "PurReqnSSPAuthor": "",
                            "PurchaseContract": "",
                            "PurReqnSourceOfSupplyType": "",
                            "PurchaseContractItem": "0",
                            "ConsumptionPosting": "",
                            "PurReqnOrigin": "R",
                            "PurReqnSSPCatalog": "",
                            "PurReqnSSPCatalogItem": "",
                            "PurReqnSSPCrossCatalogItem": 0,
                            "IsPurReqnBlocked": "",
                            "ItemDeliveryAddressID": "",
                            "Language": "EN",
                            "IsClosed": false,
                            "ReleaseIsNotCompleted": false,
                            "ServicePerformer": "",
                            "ProductType": "1",
                            "PurchaseRequisitionStatus": "",
                            "ReleaseStrategy": "",
                            "PerformancePeriodStartDate": null,
                            "PerformancePeriodEndDate": null,
                            "PurchaseOrderPriceType": "",
                            "SupplierMaterialNumber": "",
                            "Batch": "",
                            "MaterialRevisionLevel": "",
                            "MinRemainingShelfLife": "0",
                            "ItemNetAmount": "1000.00",
                            "GoodsReceiptIsExpected": true,
                            "InvoiceIsExpected": true,
                            "GoodsReceiptIsNonValuated": false,
                            "RequirementTracking": "",
                            "MRPController": "",
                            "TaxCode": "",
                            "PurchaseRequisitionIsFixed": false,
                            "AddressID": "",
                            "Reservation": "0",
                            "ExpectedOverallLimitAmount": "0.00",
                            "OverallLimitAmount": "0.00",
                            "PurReqnExternalReference": "",
                            "PurReqnItemExternalReference": "",
                            "PurReqnExternalSystemId": "",
                            "PurReqnExternalSystemType": "",
                            "PurReqnTypeExternalReference": "",
                            "PurReqnProcessingType": "",
                            "PurReqnProcessingDateTime": "",
                            "ProcmtHubBackendBusSyst": "",
                            "SSPAuthorExternalBPIdnNumber": "",
                            "SSPReqrUserId": "",
                            "StockSegment": "",
                            "RequirementSegment": ""
                        }
                    ]
                }
            };

            const extservice = await cds.connect.to('API_PURCHASEREQ_PROCESS_SRV');
            const response = await extservice.send({
                method: 'POST',
                data: datas,
                path: '/A_PurchaseRequisitionHeader',
                headers: {
                    'Content-Type': 'application/json',
                    'sap-client': '200',
                }
            });

            if (response && response.PurchaseRequisition) {
                await prCollection.findOneAndUpdate(
                    { RequestNo },
                    { $set: { SAPRequestNo: response.PurchaseRequisition } },
                    { returnDocument: 'after' }
                );
                console.log(`${response.PurchaseRequisition} confirmed successfully.`);
                return req.reply(`${response.PurchaseRequisition} confirmed successfully.`);
            } else {
                req.reject(500, 'Error confirming the Purchase Requisition');
            }

        } else {
            const result = await prCollection.findOneAndUpdate(
                { RequestNo },
                { $set: { Status: Status, ...extra } },
                { returnDocument: 'after' } // return the updated document
            );

            // Send the updated document as response
            return `${RequestNo} has been ${Status} Successfully`;

        }



    });


})