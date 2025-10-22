const sendActivationEmail = async (email, pwd, codeOTP) => {
  try {
    const response = await fetch(
      EMAILJS_API_URL || 'https://api.emailjs.com/api/v1.0/email/send',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          service_id: EMAILJS_SERVICE_ID,
          template_id: EMAILJS_ACTIVATION_TEMPLATE_ID,
          user_id: EMAILJS_PUBLIC_KEY,
          template_params: {
            email,
            pwd,
            codeOTP,
            root: ownerRedirectURL,
          },
        }),
      }
    );

    const contentType = response.headers.get('content-type');
    
    let data;
    if (contentType && contentType.includes('application/json')) {
      data = await response.json();
    } else {
      data = await response.text(); // ex: "OK"
    }

    return data;
  } catch (error) {
    throw new  Error('❌ Erreur email d’activation :', error.message);
  }
};


const sendResetPasswordEmail = async (email, codeOTP) => {
  try {
    const response = await fetch(
      EMAILJS_API_URL || 'https://api.emailjs.com/api/v1.0/email/send',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          service_id: EMAILJS_SERVICE_ID,
          template_id: EMAILJS_RESET_PWD_TEMPLATE_ID,
          user_id: EMAILJS_PUBLIC_KEY,
          template_params: {
            email,
            codeOTP,
            root: ownerResetPwdURL,
          },
        }),
      }
    );


    const contentType = response.headers.get('content-type');
    
    let data;
    if (contentType && contentType.includes('application/json')) {
      data = await response.json();
    } else {
      data = await response.text(); // ex: "OK"
    }

    return data;
  } catch (error) {
    throw new  Error('❌ Erreur email de réinitialisation :', error.message);
  }
};


