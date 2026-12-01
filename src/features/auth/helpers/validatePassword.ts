// Mirrors the API rules for a new admin password (validations/authValidation.js):
// 10+ characters, upper, lower, number, one of @$!%*?&, and nothing else.
export function validatePassword(password: string) {
  const value = password || "";
  return {
    minLength: value.length >= 10,
    hasUpperCase: /[A-Z]/.test(value),
    hasLowerCase: /[a-z]/.test(value),
    hasNumber: /\d/.test(value),
    hasSpecialChar: /[@$!%*?&]/.test(value),
    onlyAllowedChars: /^[A-Za-z\d@$!%*?&]*$/.test(value),
  };
}
