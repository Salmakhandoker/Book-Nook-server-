// // const { verifyToken } = require("../utils/jwt");

// const authMiddleware = (req, res, next) => {
//   try {
//     const token = req.cookies?.token;

//     // No token
//     if (!token) {
//       return res.status(401).json({
//         success: false,
//         message: "Unauthorized: No token provided",
//       });
//     }

//     // Verify token
//     const decoded = verifyToken(token);

//     if (!decoded) {
//       return res.status(401).json({
//         success: false,
//         message: "Unauthorized: Invalid token",
//       });
//     }

//     // Attach user
//     req.user = decoded;

//     next();
//   } catch (error) {
//     return res.status(401).json({
//       success: false,
//       message: "Unauthorized: Token verification failed",
//     });
//   }
// };

// module.exports = authMiddleware;