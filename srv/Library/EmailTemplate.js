//AISP Email body :-

//Function to generate the email body for supplier creation request (FORM SEND TO VENDOR)
function getSupplierCreationEmail(vendorEmails) {
    return `
        <p>Dear Vendor,</p>

        <p>Thanks for showing the interest in doing business with us.</p>

        <p>We need more details about your orgnisation to complete the supplier onboarding process , so we require you to submit the Vendor creation form.</p>

        <p><strong>Action Required:</strong></p>
        <p>Please click the link below to access the Supplier portal and complete the required information.</p>

        <p><a href="https://airdit-19092023-jb69io75.launchpad.cfapps.ap10.hana.ondemand.com/f85b4872-d521-4865-ab8c-06e874522cfb.supplier_form.comaispsuppformaispsupplierform-0.0.1/index.html">Submit your Vendor Details</a></p>

        <p><strong>Steps to Complete the Form:</strong></p>
        <ol>
            <li>Click on the link above to access the  Supplier portal Cockpit.</li>
            <li>Log in using your registered email.</li>
            <li>Fill all the mandatory fields in the form.</li>
            <li>Review the details carefully.</li>
            <li>Once completed, hit the "Submit" button.</li>
        </ol>

        <p>If you have any questions or need assistance, please do not hesitate to contact our support team at <a href="info@airditsoftware.com">info@airditsoftware.com</a></p>

        <p>Best Regards,<br />
            Airdit Software<br />
    `;
}

//Function for Request approval mail body 
function RequestApprovalMailBody(APPROVER_ID, uniqueRequestNo) {
    return `
    <p>Dear ${APPROVER_ID},</p>
            
            <p>We hope this message finds you well.</p>
    
            <p>A vendor registration request <b>${uniqueRequestNo}</b> has been submitted and is now pending your approval.</p>
    
            <p><strong>Action Required:</strong></p>
            <p>Please review all the details carefully. If the information is accurate and complete, kindly approve the request. If you find any discrepancies or issues, please reject the request.</p>
    
            <p><strong>Steps to Approve/Reject the Request:</strong></p>
            <ol>
                <li>Log in to the Request Approval application using your credentials.</li>
                <li>Navigate to this <b>${uniqueRequestNo}</b> Request</li>
                <li>Review the vendor details associated with request <b>${uniqueRequestNo}</b>.</li>
                <li>If everything is correct, click 'Approve'. If there are issues, click 'Reject'.</li>
            </ol>
    
            <p>If you have any questions or need assistance, please do not hesitate to contact your support team.</p>
    
            <p>Thank you for your prompt attention to this matter.</p>
    
            <p>Best Regards,<br />
            Airdit Software<br />
            [012345678]</p>`

}

//Function for Registration Approval mail body 
function RegistrationApprovalMailBody(APPROVER_ID, uniqueRequestNo) {
    return `
    <p>Dear ${APPROVER_ID},</p>
            
            <p>We hope this message finds you well.</p>
    
            <p>A vendor registration request <b>${uniqueRequestNo}</b> has been submitted and is now pending your approval.</p>
    
            <p><strong>Action Required:</strong></p>
            <p>Please review all the details carefully. If the information is accurate and complete, kindly approve the request. If you find any discrepancies or issues, please reject the request.</p>
    
            <p><strong>Steps to Approve/Reject the Request:</strong></p>
            <ol>
                <li>Log in to the Registration Approval application using your credentials.</li>
                <li>Navigate to this <b>${uniqueRequestNo}</b> Request</li>
                <li>Review the vendor details associated with request <b>${uniqueRequestNo}</b>.</li>
                <li>If everything is correct, click 'Approve'. If there are issues, click 'Reject'.</li>
            </ol>
    
            <p>If you have any questions or need assistance, please do not hesitate to contact your support team.</p>
    
            <p>Thank you for your prompt attention to this matter.</p>
    
            <p>Best Regards,<br />
            Airdit Software<br />
            [012345678]</p>`

}

function SupplierFormSubmissionMailBody(APPROVER_ID, uniqueRequestNo) {
    return `
    <p>Dear ${APPROVER_ID},</p>
            
    <p>The supplier has submitted their registration form for request <b>${uniqueRequestNo}</b>.</p>

    <p>The supplier has provided all the necessary details, and the registration approval process has now begun.</p>

    <p><strong>Action Required:</strong></p>
    <p>Please review all the details carefully. If everything is correct, proceed with the approval. If there are discrepancies, take necessary actions.</p>

    <p>If you have any questions or need assistance, please do not hesitate to contact your support team.</p>

    <p>Best Regards,<br />
    Airdit Software<br />
    [012345678]</p>
    `;
}

function UserFormSubmissionMailBody(APPROVER_ID, uniqueRequestNo) {
    return `
    <p>Dear ${APPROVER_ID},</p>

    <p>A user has submitted a vendor registration request <b>${uniqueRequestNo}</b> on behalf of a supplier.</p>

    <p>This form has been filled by a representative and requires your approval.</p>

    <p><strong>Action Required:</strong></p>
    <p>Please review all details carefully. If correct, approve the request. If there are discrepancies, take appropriate action.</p>

    <p>If you have any questions, please reach out to the respective department.</p>

    <p>Best Regards,<br />
    Airdit Software<br />
    [012345678]</p>
    `;
}

//Send back mail user
function userSendbackMailBody(RNumber, instructions) {
    return `
    <p>Dear User,</p>

    <p>Your request (Request No: <strong>${RNumber}</strong>) has been sent back for further changes.</p>

    <div style="border: 1px solid #FFA500; padding: 15px; border-radius: 5px; background-color: #f9f9f9;">
        <h3 style="color: #FFA500;">Instructions for Changes:</h3>
        <p style="font-size: 16px; color: #333;">${instructions}</p>
    </div>

    <p>Please review the request and make the necessary changes before resubmitting.</p>

    <p>For any questions, please contact our support team at 
        <a href="mailto:customercare@airditsoftware.com">customercare@airditsoftware.com</a>.
    </p>

    <p>Thank you,</p>
    <p>Airdit Software</p>
`;
}

//send back supplier mail body 
function supplierSendBackMailBody(RNumber, instructions) {
    return `
                        <p>Dear Supplier,</p>
        
                        <p>Your supplier registration request (Request No: <strong>${RNumber}</strong>) requires modifications.</p>
        
                        <div style="border: 1px solid #FFA500; padding: 15px; border-radius: 5px; background-color: #f9f9f9;">
                            <h3 style="color: #FFA500;">Instructions for Changes:</h3>
                            <p style="font-size: 16px; color: #333;">${instructions}</p>
                        </div>
        
                        <p>Please update your details and resubmit your application at the earliest.</p>
        
                        <p>If you have any questions, please reach out to our support team at 
                            <a href="mailto:customercare@airditsoftware.com">customercare@airditsoftware.com</a>.
                        </p>
        
                        <p>Thank you for your cooperation.</p>
        
                        <p>Best Regards,</p>
                        <p>Airdit Software</p>
                    `;
}

//FUNCTION Re-submit the request 
function reSubmitFormMailBody(UserID, REQUEST_NO) {
    return `
                <p>Dear ${UserID},</p>
    
                <p>The request for registration (Request No: <strong>${REQUEST_NO}</strong>) has been resubmitted after necessary modifications.</p>
    
                <p>Please review the updated details and proceed with the approval process.</p>
    
                <p>For any questions, contact <a href="mailto:customercare@airditsoftware.com">customercare@airditsoftware.com</a>.</p>
    
                <p>Thank you,</p>
                <p>Airdit Software</p>
            `;
}

//function to create supplier in S4 HANA
function CreateSupplierInS4HANA(SupplierCode) {
    return `
    <p>Dear Valued Partner,</p>

    <p>Congratulations! We are thrilled to inform you that your registration request has been successfully approved.</p>

    <div style="border: 1px solid #4CAF50; padding: 15px; border-radius: 5px; background-color: #f9f9f9;">
        <h2 style="color: #4CAF50;">Your Vendor Code:</h2>
        <p style="font-size: 18px; color: #333;"><strong>${SupplierCode}</strong></p>
    </div>

    <p>Your profile has been successfully created in our system. We are excited to have you on board as a trusted partner.</p>

    <p>Next Steps:</p>
    <ul>
        <li>You will soon receive an email with further instructions on how to proceed.</li>
        <li>Make sure to review the instructions carefully and take the necessary actions promptly.</li>
    </ul>

    <p>If you have any questions or need assistance, our support team is here to help. Feel free to reach out to us at <a href="mailto:customercare@airditsoftware.com">customercare@airditsoftware.com</a> or visit our <a href="https://airditsoftware.com/">contact page</a>.</p>

    <p>Thank you for choosing to partner with Airdit Software. We look forward to a successful collaboration!</p>

    <p>Warm Regards,<br />
    Airdit Software<br />
    [012345678]</p>
`;


}

//function Registration mail body :-
function RegistrationApprovalMailBody(USER_ID, RNumber) {
    return `
    <p>Dear ${USER_ID},</p>

    <p>We hope this message finds you well.</p>

    <p>A vendor registration request <b>${RNumber}</b> has been submitted and is now pending your approval.</p>

    <p><strong>Action Required:</strong></p>
    <p>Please review all the details provided by the vendor carefully. If the information is accurate and complete, kindly approve the request. If you find any discrepancies or issues, please reject the request.</p>

    <p><strong>Steps to Approve/Reject the Request:</strong></p>
    <ol>
        <li>Log in to the Registration Approval application using your credentials.</li>
        <li>Navigate to this <b>${RNumber}</b> Request</li>
        <li>Review the vendor details associated with request <b>${RNumber}</b>.</li>
        <li>If everything is correct, click 'Approve'. If there are issues, click 'Reject'.</li>
    </ol>

    <p>If you have any questions or need assistance, please do not hesitate to contact your support team.</p>

    <p>Thank you for your prompt attention to this matter.</p>

    <p>Best Regards,<br />
     Airdit Software<br />
    [012345678]</p>
`
}

//function RejectionEmailBody 
function RejectionMailBody(REQUEST_NO) {
    return `
                <p>Dear User,</p>
    
                <p>We regret to inform you that your request (Request No: <strong>${REQUEST_NO}</strong>) has been rejected.</p>
    
                <p>If you need assistance or clarification, feel free to reach out to us at <a href="mailto:customercare@airditsoftware.com">customercare@airditsoftware</a> or visit our <a href="https://airditsoftware.com/">contact page</a>.</p>
    
                <p>Thank you for your understanding and cooperation.</p>
    
                <p>Best Regards,<br />
                Airdit Software<br />
                [012345678]</p>
            `;

}

//function Reassign user
function RegistrationApprovalMailBodyForReassign(REASSIGNED_USER_ID, REQUEST_NO) {
    return `<p>Dear ${REASSIGNED_USER_ID},</p>

<p>We wanted to inform you that the request with the following details has been reassigned to you for further action:</p>

<div style="border: 1px solid #FFA500; padding: 15px; border-radius: 5px; background-color: #f9f9f9;">
    <h3 style="color: #FFA500;">Request Number:</h3>
    <p style="font-size: 18px; color: #333;"><strong>${REQUEST_NO}</strong></p>
</div>

<p>Please review the request at your earliest convenience and take the necessary action to move it forward.</p>

<p>If you have any questions or need additional information, please do not hesitate to reach out.</p>

<p>Thank you for your prompt attention to this matter.</p>

<p>Best Regards,<br />
Airdit Software</p>
`;
}

module.exports = {
    getSupplierCreationEmail,
    RequestApprovalMailBody,
    RegistrationApprovalMailBody,
    UserFormSubmissionMailBody,
    SupplierFormSubmissionMailBody,
    userSendbackMailBody,
    supplierSendBackMailBody,
    reSubmitFormMailBody,
    CreateSupplierInS4HANA,
    RegistrationApprovalMailBody,
    RejectionMailBody,
    RegistrationApprovalMailBodyForReassign
    
};
