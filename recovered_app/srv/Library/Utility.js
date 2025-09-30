const cds = require('@sap/cds');
const DBConn = require('./DBConn');

module.exports = {
    GetNextNumber: async function(type) {
        const { database } = await DBConn.getConnection();
        const collection = database.collection('NumberRangeMASTER');

        try {
            const numberRange = await collection.findOne({ TYPE: type });

            if (!numberRange) {
                throw new Error(`Number range for type ${type} not found`);
            }

           
            if (numberRange.NEXT > numberRange.END) {
                throw new Error(`Number range for type ${type} has exceeded its limit`);
            }

        
            const updatedNumberRange = {
                CURRENT: numberRange.NEXT,
                NEXT: numberRange.NEXT + 1,
                
            };

         
            await collection.updateOne(
                { TYPE: type },
                { $set: updatedNumberRange }
            );



            return updatedNumberRange.CURRENT;
        } catch (error) {
            console.error("Error in GetNextNumber:", error);
            throw error;
        }
    }
};
