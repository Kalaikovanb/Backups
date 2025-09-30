
const { MongoClient } = require("mongodb");
 
let client;
 
module.exports = {
    getConnection: async function () {
        // const mongoDBConnectionURI = 'mongodb+srv://azure:omJdbFpGU5RJBqQm@cluster1.qbami.mongodb.net/?retryWrites=true&w=majority&appName=Cluster1'
        const mongoDBConnectionURI = "mongodb+srv://azure:omJdbFpGU5RJBqQm@cluster1.qbami.mongodb.net/?retryWrites=true&w=majority&appName=Cluster1";
        if (!client || !client.topology?.isConnected()) {
            client = new MongoClient(mongoDBConnectionURI, {
                useNewUrlParser: true,
                useUnifiedTopology: true,
                maxPoolSize: 200,
            });
 
            try {
                await client.connect();
            } catch (err) {
                console.error("MongoDB connection failed:", err);
                throw err;
            }
        }
        // const database = client.db('AGPTRIAL');
        const database = client.db('AISP');
        return {  database };
    }
};