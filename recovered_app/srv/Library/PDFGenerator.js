const PDFDocument = require('pdfkit');

function generatePDF(data) {
  const doc = new PDFDocument();
  const buffers = [];

  doc.on('data', buffers.push.bind(buffers));
  doc.on('end', () => {
    const pdfData = Buffer.concat(buffers);
    return pdfData;
  });

  // Add content to the PDF
  doc.fontSize(16).text('Form Preview', { underline: true });
  doc.moveDown();
  
  doc.fontSize(12).text(`Vendor Organisation Name: ${data.vendorOrganizationName || ''}`);
  doc.text(`Priority: ${data.priority || ''}`);
  doc.text(`Contact Person: ${data.contactPerson || ''}`);
  doc.moveDown();

  doc.fontSize(14).text('Complete Office Address', { underline: true });
  doc.moveDown();
  
  doc.fontSize(12).text(`Street: ${data.street || ''}`);
  doc.text(`Street 2: ${data.street2 || ''}`);
  doc.text(`Street 3: ${data.street3 || ''}`);
  doc.text(`City: ${data.city || ''}`);
  doc.text(`State: ${data.state || ''}`);
  doc.text(`Country: ${data.country || ''}`);
  doc.text(`Email Address: ${data.emailAddress || ''}`);
  doc.text(`Email Address for Payment: ${data.emailForPayment || ''}`);
  doc.text(`Telephone No: ${data.telephoneNo || ''}`);
  
  doc.end();

  return buffers;
}

module.exports = generatePDF;
