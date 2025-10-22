const mailTest = (mail) => {
  const emailRegex = /\S+@\S+\.\S+/;
  if (!emailRegex.test(mail)) {
    return false;
  } else {
    return true;
  }
};

export default mailTest;
