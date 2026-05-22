const express = require("express");
const router = express.Router();

const {
  getAllRooms,
  getSingleRoom,
  addRoom,
  updateRoom,
  deleteRoom,
  getMyRooms,
} = require("../controllers/roomController");

const verifyToken = require("../middleware/verifyToken"); // ✅ IMPORTANT

/*
========================================
PUBLIC ROUTES
========================================
*/

// Get all rooms (public)
router.get("/", getAllRooms);

// Get single room (public)
router.get("/:id", getSingleRoom);

/*
========================================
PRIVATE ROUTES (LOGIN REQUIRED)
========================================
*/

// Create room (logged in user)
router.post("/", verifyToken, addRoom);

// My rooms (logged in user only)
router.get("/my/:email", verifyToken, getMyRooms);

// Update room (OWNER ONLY handled in controller)
router.put("/:id", verifyToken, updateRoom);

// Delete room (OWNER ONLY handled in controller)
router.delete("/:id", verifyToken, deleteRoom);

module.exports = router;