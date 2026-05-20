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
    res.status(500).send({ message: error.message });
  }
};

/* =========================
GET SINGLE ROOM
========================= */
const getSingleRoom = async (req, res) => {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ message: "Invalid room id" });
    }

    const room = await roomsCollection.findOne({
      _id: new ObjectId(id),
    });

    if (!room) {
      return res.status(404).send({ message: "Room not found" });
    }

    res.send(room);
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
};

/* =========================
ADD ROOM (NO AUTH)
========================= */
const addRoom = async (req, res) => {
  try {
    const { ownerEmail, roomName, image, hourlyRate, description } = req.body;

    if (!ownerEmail || !roomName || !image || !hourlyRate) {
      return res.status(400).send({
        message: "Missing required fields",
      });
    }

    const room = {
      ownerEmail,
      roomName,
      image,
      hourlyRate: Number(hourlyRate),
      description: description || "",
      createdAt: new Date(),
      bookingCount: 0,
    };

    const result = await roomsCollection.insertOne(room);

    res.send({
      success: true,
      insertedId: result.insertedId,
    });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
};

/* =========================
UPDATE ROOM (OWNER EMAIL CHECK)
========================= */
const updateRoom = async (req, res) => {
  try {
    const { id } = req.params;
    const { ownerEmail, ...updateData } = req.body;

    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ message: "Invalid room id" });
    }

    const room = await roomsCollection.findOne({
      _id: new ObjectId(id),
    });

    if (!room) {
      return res.status(404).send({ message: "Room not found" });
    }

    if (room.ownerEmail !== ownerEmail) {
      return res.status(403).send({
        message: "You are not the owner of this room",
      });
    }

    const result = await roomsCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: updateData }
    );

    res.send({
      success: true,
      result,
    });
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
};

/* =========================
DELETE ROOM (OWNER EMAIL CHECK)
========================= */
const deleteRoom = async (req, res) => {
  try {
    const { id } = req.params;
    const { ownerEmail } = req.body;

    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ message: "Invalid room id" });
    }

    const room = await roomsCollection.findOne({
      _id: new ObjectId(id),
    });

    if (!room) {
      return res.status(404).send({ message: "Room not found" });
    }

    if (room.ownerEmail !== ownerEmail) {
      return res.status(403).send({
        message: "You are not the owner of this room",
      });
    }

    // delete related bookings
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
    res.status(500).send({ message: error.message });
  }
};

module.exports = {
  getAllRooms,
  getSingleRoom,
  addRoom,
  updateRoom,
  deleteRoom,
};