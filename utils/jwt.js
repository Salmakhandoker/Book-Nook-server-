// const jwt = require("jsonwebtoken");

// /* GENERATE TOKEN */
// const generateToken = (user) => {
//   return jwt.sign(
//     {
//       userId: user._id,
//       email: user.email,
//     },
//     process.env.JWT_SECRET,
//     {
//       expiresIn: "7d",
//     }
//   );
// };

// /* VERIFY TOKEN */
// const verifyToken = (token) => {
//   return jwt.verify(token, process.env.JWT_SECRET);
// };

// module.exports = {
//   generateToken,
//   verifyToken,
// };