const { ObjectId } = require("mongodb");
const { client } = require("../config/db");

const db = client.db("studyNookDB");
const roomsCollection = db.collection("rooms");
const bookingsCollection = db.collection("bookings");

/* =========================
GET ALL ROOMS (SEARCH + FILTER)
========================= */
const getAllRooms = async (req, res) => {
  try {
    const { search = "", amenities } = req.query;

    let query = {};

    // SEARCH (case insensitive)
    if (search.trim()) {
      query.roomName = {
        $regex: search,
        $options: "i",
      };
    }

    // FILTER AMENITIES
    if (amenities) {
      const arr = amenities
        .split(",")
        .map((a) => a.trim());

      query.amenities = { $in: arr };
    }

    const rooms = await roomsCollection
      .find(query)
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
    const room = req.body;

    if (!room.roomName || !room.image || !room.hourlyRate) {
      return res.status(400).send({
        success: false,
        message: "Missing required fields",
      });
    }

    const newRoom = {
      ...room,
      hourlyRate: Number(room.hourlyRate),
      capacity: Number(room.capacity || 1),
      amenities: room.amenities || [],
      bookingCount: 0,
      createdAt: new Date(),
    };

    const result = await roomsCollection.insertOne(newRoom);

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
UPDATE ROOM (FIXED OWNER CHECK OPTIONAL)
========================= */
const updateRoom = async (req, res) => {
  try {
    const { id } = req.params;
    const { ownerEmail, ...updateData } = req.body;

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

    // OPTIONAL OWNER CHECK (safe mode)
    if (ownerEmail && room.ownerEmail !== ownerEmail) {
      return res.status(403).send({
        success: false,
        message: "Not allowed",
      });
    }

    const result = await roomsCollection.updateOne(
      { _id: new ObjectId(id) },
      {
        $set: {
          ...updateData,
          hourlyRate: Number(updateData.hourlyRate),
          capacity: Number(updateData.capacity),
        },
      }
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

    if (ownerEmail && room.ownerEmail !== ownerEmail) {
      return res.status(403).send({
        success: false,
        message: "Not allowed",
      });
    }

    await bookingsCollection.deleteMany({ roomId: id });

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
  updateRoom,
  deleteRoom,
};