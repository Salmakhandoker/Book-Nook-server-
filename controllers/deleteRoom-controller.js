const { ObjectId } = require("mongodb");
const { client } = require("../config/db");

const roomsCollection =
  client.db("studyNookDB").collection("rooms");

const bookingsCollection =
  client.db("studyNookDB").collection("bookings");

const deleteRoom = async (req, res) => {
  try {
    const { id } = req.params;
    const { userEmail } = req.body;

    // VALIDATION
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({
        success: false,
        message: "Invalid room ID",
      });
    }

    if (!userEmail) {
      return res.status(400).send({
        success: false,
        message: "userEmail is required",
      });
    }

    // FIND ROOM
    const room = await roomsCollection.findOne({
      _id: new ObjectId(id),
    });

    if (!room) {
      return res.status(404).send({
        success: false,
        message: "Room not found",
      });
    }

    // OWNER CHECK
    if (room.ownerEmail !== userEmail) {
      return res.status(403).send({
        success: false,
        message: "Not allowed",
      });
    }

    // DELETE BOOKINGS (FIXED SAFETY)
    await bookingsCollection.deleteMany({
      roomId: id,
    });

    // DELETE ROOM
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

module.exports = { deleteRoom };