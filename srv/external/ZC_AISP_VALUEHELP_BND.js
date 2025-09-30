const cds = require('@sap/cds');

module.exports = async (srv) => 
{        
    // Using CDS API      
    const ZC_AISP_VALUEHELP_BND = await cds.connect.to("ZC_AISP_VALUEHELP_BND"); 
      srv.on('READ', 'SAP__UnitsOfMeasure', req => ZC_AISP_VALUEHELP_BND.run(req.query)); 
      srv.on('READ', 'ZC_AISP_PRA_STORAGELOCATION_VH', req => ZC_AISP_VALUEHELP_BND.run(req.query)); 
      srv.on('READ', 'ZC_AISP_PRA_PURCHASEORG_VH', req => ZC_AISP_VALUEHELP_BND.run(req.query)); 
      srv.on('READ', 'ZC_AISP_PRA_PURCHASEGROUP_VH', req => ZC_AISP_VALUEHELP_BND.run(req.query)); 
      srv.on('READ', 'ZC_AISP_PRA_PLANT_VH', req => ZC_AISP_VALUEHELP_BND.run(req.query)); 
      srv.on('READ', 'ZC_AISP_PRA_MATERIAL_VH', req => ZC_AISP_VALUEHELP_BND.run(req.query)); 
      srv.on('READ', 'ZC_AISP_PRA_DOCUMENTTYPE_VH', req => ZC_AISP_VALUEHELP_BND.run(req.query)); 
      srv.on('READ', 'ZC_AISP_PRA_CURRENCY_VH', req => ZC_AISP_VALUEHELP_BND.run(req.query)); 
      srv.on('READ', 'ZC_AISP_PRA_COMPANYCODE_VH', req => ZC_AISP_VALUEHELP_BND.run(req.query)); 
      srv.on('READ', 'ZC_AISP_PRA_ACCOUNTASNMT_VH', req => ZC_AISP_VALUEHELP_BND.run(req.query)); 
}