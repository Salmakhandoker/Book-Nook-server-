const { ObjectId } = require("mongodb");
const { client } = require("../config/db");

const bookingsCollection =
  client.db("studyNookDB").collection("bookings");

const roomsCollection =
  client.db("studyNookDB").collection("rooms");

/* =========================
CREATE BOOKING (FIXED)
========================= */
const createBooking = async (req, res) => {
  try {
    const {
      roomId,
      date,
      startTime,
      endTime,
      note,
      userEmail,
    } = req.body;

    if (!roomId || !date || !startTime || !endTime || !userEmail) {
      return res.status(400).json({
        success: false,
        message: "Missing booking information",
      });
    }

    if (!ObjectId.isValid(roomId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid room ID",
      });
    }

    const room = await roomsCollection.findOne({
      _id: new ObjectId(roomId),
    });

    if (!room) {
      return res.status(404).json({
        success: false,
        message: "Room not found",
      });
    }

    const startHour = Number(startTime.split(":")[0]);
    const endHour = Number(endTime.split(":")[0]);

    if (endHour <= startHour) {
      return res.status(400).json({
        success: false,
        message: "Invalid time range",
      });
    }

    // FIXED CONFLICT CHECK
    const conflict = await bookingsCollection.findOne({
      roomId,
      date,
      status: "confirmed",
      startTime: { $lt: endTime },
      endTime: { $gt: startTime },
    });

    if (conflict) {
      return res.status(409).json({
        success: false,
        message: "Time slot already booked",
      });
    }

    const totalCost =
      (endHour - startHour) * room.hourlyRate;

    const booking = {
      roomId,
      userEmail,
      date,
      startTime,
      endTime,
      note: note || "",
      totalCost,
      status: "confirmed",
      createdAt: new Date(),
    };

    const result =
      await bookingsCollection.insertOne(booking);

    await roomsCollection.updateOne(
      { _id: new ObjectId(roomId) },
      { $inc: { bookingCount: 1 } }
    );

    return res.status(201).json({
      success: true,
      insertedId: result.insertedId,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/* =========================
GET MY BOOKINGS (FIXED)
========================= */
const getMyBookings = async (req, res) => {
  try {
    const { userEmail } = req.query;

    if (!userEmail) {
      return res.status(400).json({
        success: false,
        message: "userEmail required",
      });
    }

    const bookings = await bookingsCollection
      .find({ userEmail })
      .sort({ createdAt: -1 })
      .toArray();

    const enriched = await Promise.all(
      bookings.map(async (b) => {
        const room = await roomsCollection.findOne({
          _id: new ObjectId(b.roomId),
        });

        return { ...b, room };
      })
    );

    res.json(enriched);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/* =========================
CANCEL BOOKING (FIXED SAFETY)
========================= */
const cancelBooking = async (req, res) => {
  try {
    const { id } = req.params;
    const { userEmail } = req.body;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID",
      });
    }

    if (!userEmail) {
      return res.status(400).json({
        success: false,
        message: "userEmail required",
      });
    }

    const booking = await bookingsCollection.findOne({
      _id: new ObjectId(id),
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    if (booking.userEmail !== userEmail) {
      return res.status(403).json({
        success: false,
        message: "Not allowed",
      });
    }

    if (booking.status === "cancelled") {
      return res.status(400).json({
        success: false,
        message: "Already cancelled",
      });
    }

    await bookingsCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: { status: "cancelled" } }
    );

    await roomsCollection.updateOne(
      { _id: new ObjectId(booking.roomId) },
      { $inc: { bookingCount: -1 } }
    );

    res.json({
      success: true,
      message: "Booking cancelled",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  createBooking,
  getMyBookings,
  cancelBooking,
};