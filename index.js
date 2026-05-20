const express = require("express");
const bcrypt = require("bcryptjs");
const cors = require("cors");
require("dotenv").config();

const { MongoClient, ObjectId } = require("mongodb");

const app = express();

/* ======================
MIDDLEWARE
====================== */

app.use(
  cors({
    origin: "http://localhost:3000",
    credentials: true,
  })
);

app.use(express.json());

/* ======================
DB
====================== */

const client = new MongoClient(process.env.MONGODB_URI);

let roomsCollection;
let bookingsCollection;
let usersCollection;

/* ======================
RUN SERVER
====================== */

async function run() {
  await client.connect();

  console.log("✅ MongoDB Connected");

  const db = client.db("studynookDB");

  roomsCollection = db.collection("rooms");
  bookingsCollection = db.collection("bookings");
  usersCollection = db.collection("users");

  /* ======================
  AUTH
  ====================== */

  // SIGNUP
  app.post("/api/auth/signup", async (req, res) => {
    try {
      const { name, email, password, photo } = req.body;

      const exists = await usersCollection.findOne({ email });

      if (exists) {
        return res.status(400).send({
          success: false,
          message: "User already exists",
        });
      }

      const hashed = await bcrypt.hash(password, 10);

      await usersCollection.insertOne({
        name,
        email,
        password: hashed,
        photo,
        createdAt: new Date(),
      });

      res.send({
        success: true,
        message: "Registration successful",
      });
    } catch (error) {
      res.status(500).send({
        success: false,
        message: error.message,
      });
    }
  });

  // SIGNIN
  app.post("/api/auth/signin", async (req, res) => {
    try {
      const { email, password } = req.body;

      const user = await usersCollection.findOne({ email });

      if (!user) {
        return res.status(404).send({
          success: false,
          message: "User not found",
        });
      }

      const match = await bcrypt.compare(password, user.password);

      if (!match) {
        return res.status(401).send({
          success: false,
          message: "Invalid password",
        });
      }

      res.send({
        success: true,
        message: "Login successful",
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          photo: user.photo,
        },
      });
    } catch (error) {
      res.status(500).send({
        success: false,
        message: error.message,
      });
    }
  });

  /* ======================
  ROOMS
  ====================== */

  // GET ALL ROOMS
  app.get("/api/rooms", async (req, res) => {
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
  });

  // GET SINGLE ROOM
  app.get("/api/rooms/:id", async (req, res) => {
    try {
      const id = req.params.id;

      if (!ObjectId.isValid(id)) {
        return res.status(400).send({
          message: "Invalid ID",
        });
      }

      const room = await roomsCollection.findOne({
        _id: new ObjectId(id),
      });

      if (!room) {
        return res.status(404).send({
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
  });

  // ADD ROOM
  app.post("/api/rooms", async (req, res) => {
    try {
      const room = req.body;

      room.createdAt = new Date();
      room.bookingCount = 0;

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
  });

  /* ======================
  BOOKINGS
  ====================== */

  // CREATE BOOKING
  app.post("/api/bookings", async (req, res) => {
    try {
      const booking = req.body;

      const conflict = await bookingsCollection.findOne({
        roomId: booking.roomId,
        date: booking.date,
        status: "confirmed",
        $or: [
          {
            startTime: { $lt: booking.endTime },
            endTime: { $gt: booking.startTime },
          },
        ],
      });

      if (conflict) {
        return res.status(400).send({
          success: false,
          message: "Time slot already booked",
        });
      }

      const result = await bookingsCollection.insertOne({
        ...booking,
        status: "confirmed",
        createdAt: new Date(),
      });

      await roomsCollection.updateOne(
        { _id: new ObjectId(booking.roomId) },
        { $inc: { bookingCount: 1 } }
      );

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
  });

  // MY BOOKINGS
  app.get("/api/bookings/my/:email", async (req, res) => {
    try {
      const bookings = await bookingsCollection
        .find({
          userEmail: req.params.email,
        })
        .toArray();

      for (let booking of bookings) {
        booking.room = await roomsCollection.findOne({
          _id: new ObjectId(booking.roomId),
        });
      }

      res.send(bookings);
    } catch (error) {
      res.status(500).send({
        success: false,
        message: error.message,
      });
    }
  });

  // CANCEL BOOKING
  app.patch("/api/bookings/:id/cancel", async (req, res) => {
    try {
      const id = req.params.id;

      const booking = await bookingsCollection.findOne({
        _id: new ObjectId(id),
      });

      if (!booking) {
        return res.status(404).send({
          message: "Booking not found",
        });
      }

      await bookingsCollection.updateOne(
        { _id: new ObjectId(id) },
        {
          $set: {
            status: "cancelled",
          },
        }
      );

      await roomsCollection.updateOne(
        { _id: new ObjectId(booking.roomId) },
        { $inc: { bookingCount: -1 } }
      );

      res.send({
        success: true,
        message: "Booking cancelled",
      });
    } catch (error) {
      res.status(500).send({
        success: false,
        message: error.message,
      });
    }
  });

  /* ======================
  ROOT
  ====================== */

  app.get("/", (req, res) => {
    res.send("StudyNook Server Running");
  });

  /* ======================
  SERVER
  ====================== */

  app.listen(5000, () => {
    console.log("🚀 Server running on port 5000");
  });
}

run().catch(console.error);