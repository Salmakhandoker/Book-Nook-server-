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
    res.status(500).send({
      success: false,
      message: error.message,
    });
  }
};

/* =========================
GET SINGLE ROOM
========================= */
const getSingleRoom = async (req, res) => {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).send({
        success: false,
        message: "Invalid room id",
      });
    }

    const room = await roomsCollection.findOne({
      _id: new ObjectId(id),
    });

    if (!room) {
      return res.status(404).send({
        success: false,
        message: "Room not found",
      });
    }

    res.send(room);
  } catch (error) {
    res.status(500).send({
      success: false,
      message: error.message,
    });
  }
};

/* =========================
ADD ROOM
========================= */
const addRoom = async (req, res) => {
  try {
    const {
      ownerEmail,
      ownerName,
      ownerPhoto,
      roomName,
      image,
      hourlyRate,
      description,
      floor,
      capacity,
      amenities,
    } = req.body;

    if (!ownerEmail || !roomName || !image || !hourlyRate) {
      return res.status(400).send({
        success: false,
        message: "Missing required fields",
      });
    }

    const room = {
      ownerEmail,
      ownerName: ownerName || "",
      ownerPhoto: ownerPhoto || "",
      roomName,
      image,
      hourlyRate: Number(hourlyRate),
      description: description || "",
      floor: floor || "",
      capacity: Number(capacity) || 1,

      // FIX: always store as array
      amenities: Array.isArray(amenities)
        ? amenities
        : (amenities || "")
            .split(",")
            .map((a) => a.trim())
            .filter(Boolean),

      bookingCount: 0,
      createdAt: new Date(),
    };

    const result = await roomsCollection.insertOne(room);

    res.send({
      success: true,
      insertedId: result.insertedId,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: error.message,
    });
  }
};

/* =========================
GET MY ROOMS
========================= */
const getMyRooms = async (req, res) => {
  try {
    const { email } = req.params;

    const rooms = await roomsCollection
      .find({ ownerEmail: email })
      .sort({ createdAt: -1 })
      .toArray();

    res.send(rooms);
  } catch (error) {
    res.status(500).send({
      success: false,
      message: error.message,
    });
  }
};

/* =========================
UPDATE ROOM
========================= */
const updateRoom = async (req, res) => {
  try {
    const { id } = req.params;
    const { ownerEmail, ...data } = req.body;

    if (!ObjectId.isValid(id)) {
      return res.status(400).send({
        success: false,
        message: "Invalid room id",
      });
    }

    const room = await roomsCollection.findOne({
      _id: new ObjectId(id),
    });

    if (!room) {
      return res.status(404).send({
        success: false,
        message: "Room not found",
      });
    }

    if (room.ownerEmail !== ownerEmail) {
      return res.status(403).send({
        success: false,
        message: "Not authorized",
      });
    }

    // CLEAN DATA
    const updateData = {
      ...data,
      hourlyRate: Number(data.hourlyRate),
      capacity: Number(data.capacity),

      amenities: Array.isArray(data.amenities)
        ? data.amenities
        : (data.amenities || "")
            .split(",")
            .map((a) => a.trim())
            .filter(Boolean),
    };

    const result = await roomsCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: updateData }
    );

    res.send({
      success: true,
      message: "Room updated successfully",
      result,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: error.message,
    });
  }
};

/* =========================
DELETE ROOM
========================= */
const deleteRoom = async (req, res) => {
  try {
    const { id } = req.params;
    const { ownerEmail } = req.body;

    if (!ObjectId.isValid(id)) {
      return res.status(400).send({
        success: false,
        message: "Invalid room id",
      });
    }

    const room = await roomsCollection.findOne({
      _id: new ObjectId(id),
    });

    if (!room) {
      return res.status(404).send({
        success: false,
        message: "Room not found",
      });
    }

    if (room.ownerEmail !== ownerEmail) {
      return res.status(403).send({
        success: false,
        message: "Not authorized",
      });
    }

    // DELETE BOOKINGS RELATED
    await bookingsCollection.deleteMany({
      roomId: id, // change to ObjectId(id) if your DB uses ObjectId
    });

    const result = await roomsCollection.deleteOne({
      _id: new ObjectId(id),
    });

    res.send({
      success: true,
      message: "Room deleted successfully",
      result,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: error.message,
    });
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