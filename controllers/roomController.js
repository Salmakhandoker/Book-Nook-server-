const { ObjectId } = require("mongodb");
const { client } = require("../config/db");

const roomsCollection = client.db("studyNookDB").collection("rooms");
const bookingsCollection = client.db("studyNookDB").collection("bookings");

/* =========================
GET ALL ROOMS
========================= */
const getAllRooms = async (req, res) => {
  try {
    const rooms = await roomsCollection
      .find()
      .sort({ createdAt: -1 })
      .toArray();
    res.send(rooms);
  } catch (error) {
    res.status(500).send({ success: false, message: error.message });
  }
};

/* =========================
GET SINGLE ROOM
========================= */
const getSingleRoom = async (req, res) => {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ success: false, message: "Invalid room id" });
    }

    const room = await roomsCollection.findOne({ _id: new ObjectId(id) });

    if (!room) {
      return res.status(404).send({ success: false, message: "Room not found" });
    }

    res.send(room);
  } catch (error) {
    res.status(500).send({ success: false, message: error.message });
  }
};

/* =========================
ADD ROOM
========================= */
const addRoom = async (req, res) => {
  try {
    const {
      ownerEmail, ownerName, ownerPhoto,
      roomName, image, hourlyRate,
      description, floor, capacity, amenities,
    } = req.body;

    if (!ownerEmail || !roomName || !image || !hourlyRate) {
      return res.status(400).send({
        success: false,
        message: "Missing required fields",
      });
    }

    const room = {
      // ✅ FIX: always normalize email to lowercase on save
      ownerEmail: ownerEmail.trim().toLowerCase(),
      ownerName,
      ownerPhoto,
      roomName,
      image,
      hourlyRate: Number(hourlyRate),
      description,
      floor,
      capacity: Number(capacity),
      amenities: Array.isArray(amenities)
        ? amenities
        : (amenities || "").split(",").map((a) => a.trim()),
      bookingCount: 0,
      createdAt: new Date(),
    };

    const result = await roomsCollection.insertOne(room);
    res.send({ success: true, insertedId: result.insertedId });
  } catch (error) {
    res.status(500).send({ success: false, message: error.message });
  }
};

/* =========================
GET MY ROOMS
========================= */
const getMyRooms = async (req, res) => {
  try {
    const { email } = req.params;

    const rooms = await roomsCollection
      // ✅ FIX: normalize email in query
      .find({ ownerEmail: email.trim().toLowerCase() })
      .sort({ createdAt: -1 })
      .toArray();

    res.send(rooms);
  } catch (error) {
    res.status(500).send({ success: false, message: error.message });
  }
};

/* =========================
UPDATE ROOM (OWNER ONLY)
========================= */
const updateRoom = async (req, res) => {
  try {
    const { id } = req.params;
    const { ownerEmail, ...updateData } = req.body;

    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ success: false, message: "Invalid room id" });
    }

    if (!ownerEmail) {
      return res.status(400).send({ success: false, message: "ownerEmail is required" });
    }

    const room = await roomsCollection.findOne({ _id: new ObjectId(id) });

    if (!room) {
      return res.status(404).send({ success: false, message: "Room not found" });
    }

    // ✅ FIX: normalized comparison both sides
    if (room.ownerEmail.trim().toLowerCase() !== ownerEmail.trim().toLowerCase()) {
      return res.status(403).send({ success: false, message: "Not authorized" });
    }

    const result = await roomsCollection.updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          ...updateData,
          hourlyRate: Number(updateData.hourlyRate),
          capacity: Number(updateData.capacity),
          amenities: Array.isArray(updateData.amenities)
            ? updateData.amenities
            : (updateData.amenities || "").split(",").map((a) => a.trim()),
          updatedAt: new Date(),
        },
      }
    );

    res.send({ success: true, message: "Room updated", result });
  } catch (error) {
    res.status(500).send({ success: false, message: error.message });
  }
};

/* =========================
DELETE ROOM (OWNER ONLY)
========================= */
const deleteRoom = async (req, res) => {
  try {
    const { id } = req.params;

    // ✅ FIX 1: Read ownerEmail from req.QUERY not req.body
    // HTTP DELETE body is unreliable — many servers/proxies strip it silently
    const ownerEmail = req.query.ownerEmail;

    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ success: false, message: "Invalid room ID" });
    }

    if (!ownerEmail) {
      return res.status(400).send({ success: false, message: "ownerEmail is required" });
    }

    const room = await roomsCollection.findOne({ _id: new ObjectId(id) });

    if (!room) {
      return res.status(404).send({ success: false, message: "Room not found" });
    }

    // ✅ FIX 2: normalized comparison
    if (room.ownerEmail.trim().toLowerCase() !== ownerEmail.trim().toLowerCase()) {
      return res.status(403).send({
        success: false,
        message: "You are not allowed to delete this room",
      });
    }

    // ✅ FIX 3: bookings may store roomId as a plain string OR ObjectId
    // $or handles both cases so no bookings are accidentally left behind
    await bookingsCollection.deleteMany({
      $or: [
        { roomId: id },
        { roomId: new ObjectId(id) },
      ],
    });

    const result = await roomsCollection.deleteOne({ _id: new ObjectId(id) });

    return res.send({
      success: true,
      message: "Room deleted successfully",
      result,
    });
  } catch (error) {
    return res.status(500).send({ success: false, message: error.message });
  }
};

module.exports = {
  getAllRooms,
  getSingleRoom,
  addRoom,
  getMyRooms,
  updateRoom,
  deleteRoom,
};