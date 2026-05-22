const express = require("express");

const bcrypt = require("bcryptjs");

const cors = require("cors");

require("dotenv").config();

const {
  MongoClient,
  ObjectId,
} = require("mongodb");

/*
========================================
APP
========================================
*/

const app = express();

/*
========================================
MIDDLEWARE
========================================
*/

app.use(
  cors({
    origin: "http://localhost:3000",
    credentials: true,
  })
);

app.use(express.json());

/*
========================================
MONGODB
========================================
*/

const client = new MongoClient(
  process.env.MONGODB_URI
);

let roomsCollection;

let bookingsCollection;

let usersCollection;

/*
========================================
RUN SERVER
========================================
*/

async function run() {
  try {
    await client.connect();

    console.log(
      "✅ MongoDB Connected"
    );

    const db =
      client.db("studynookDB");

    roomsCollection =
      db.collection("rooms");

    bookingsCollection =
      db.collection("bookings");

    usersCollection =
      db.collection("users");

    /*
    ========================================
    ROOT
    ========================================
    */

    app.get("/", (req, res) => {
      res.send(
        "StudyNook Server Running"
      );
    });

    /*
    ========================================
    AUTH
    ========================================
    */

    // SIGNUP
    app.post(
      "/api/auth/signup",
      async (req, res) => {
        try {
          const {
            name,
            email,
            password,
            photo,
          } = req.body;

          if (
            !name ||
            !email ||
            !password ||
            !photo
          ) {
            return res
              .status(400)
              .send({
                success: false,
                message:
                  "All fields are required",
              });
          }

          const existingUser =
            await usersCollection.findOne(
              {
                email,
              }
            );

          if (existingUser) {
            return res
              .status(400)
              .send({
                success: false,
                message:
                  "User already exists",
              });
          }

          const hashedPassword =
            await bcrypt.hash(
              password,
              10
            );

          const user = {
            name,
            email,
            password:
              hashedPassword,
            photo,
            createdAt:
              new Date(),
          };

          await usersCollection.insertOne(
            user
          );

          res.send({
            success: true,
            message:
              "Registration successful",
          });
        } catch (error) {
          res
            .status(500)
            .send({
              success: false,
              message:
                error.message,
            });
        }
      }
    );

    // SIGNIN
    app.post(
      "/api/auth/signin",
      async (req, res) => {
        try {
          const {
            email,
            password,
          } = req.body;

          const user =
            await usersCollection.findOne(
              {
                email,
              }
            );

          if (!user) {
            return res
              .status(404)
              .send({
                success: false,
                message:
                  "User not found",
              });
          }

          const isMatch =
            await bcrypt.compare(
              password,
              user.password
            );

          if (!isMatch) {
            return res
              .status(401)
              .send({
                success: false,
                message:
                  "Invalid password",
              });
          }

          res.send({
            success: true,
            message:
              "Login successful",

            user: {
              _id: user._id,
              name: user.name,
              email:
                user.email,
              photo:
                user.photo,
            },
          });
        } catch (error) {
          res
            .status(500)
            .send({
              success: false,
              message:
                error.message,
            });
        }
      }
    );

    /*
    ========================================
    ROOMS
    ========================================
    */

    // GET ALL ROOMS
    app.get(
      "/api/rooms",
      async (req, res) => {
        try {
          const rooms =
            await roomsCollection
              .find()
              .sort({
                createdAt: -1,
              })
              .toArray();

          res.send(rooms);
        } catch (error) {
          res
            .status(500)
            .send({
              success: false,
              message:
                error.message,
            });
        }
      }
    );

    // GET SINGLE ROOM
    app.get(
      "/api/rooms/:id",
      async (req, res) => {
        try {
          const {
            id,
          } = req.params;

          if (
            !ObjectId.isValid(id)
          ) {
            return res
              .status(400)
              .send({
                success: false,
                message:
                  "Invalid room ID",
              });
          }

          const room =
            await roomsCollection.findOne(
              {
                _id:
                  new ObjectId(
                    id
                  ),
              }
            );

          if (!room) {
            return res
              .status(404)
              .send({
                success: false,
                message:
                  "Room not found",
              });
          }

          res.send(room);
        } catch (error) {
          res
            .status(500)
            .send({
              success: false,
              message:
                error.message,
            });
        }
      }
    );

    // ADD ROOM
    app.post(
      "/api/rooms",
      async (req, res) => {
        try {
          const room =
            req.body;

          room.createdAt =
            new Date();

          room.bookingCount = 0;

          const result =
            await roomsCollection.insertOne(
              room
            );

          res.send({
            success: true,
            insertedId:
              result.insertedId,
          });
        } catch (error) {
          res
            .status(500)
            .send({
              success: false,
              message:
                error.message,
            });
        }
      }
    );

    // UPDATE ROOM
    app.put(
      "/api/rooms/:id",
      async (req, res) => {
        try {
          const {
            id,
          } = req.params;

          const updatedData =
            req.body;

          const result =
            await roomsCollection.updateOne(
              {
                _id:
                  new ObjectId(
                    id
                  ),
              },
              {
                $set:
                  updatedData,
              }
            );

          res.send({
            success: true,
            modifiedCount:
              result.modifiedCount,
          });
        } catch (error) {
          res
            .status(500)
            .send({
              success: false,
              message:
                error.message,
            });
        }
      }
    );

    // DELETE ROOM
    app.delete(
      "/api/rooms/:id",
      async (req, res) => {
        try {
          const {
            id,
          } = req.params;

          const result =
            await roomsCollection.deleteOne(
              {
                _id:
                  new ObjectId(
                    id
                  ),
              }
            );

          res.send({
            success: true,
            deletedCount:
              result.deletedCount,
          });
        } catch (error) {
          res
            .status(500)
            .send({
              success: false,
              message:
                error.message,
            });
        }
      }
    );

    /*
    ========================================
    BOOKINGS
    ========================================
    */

    // CREATE BOOKING
    app.post(
      "/api/bookings",
      async (req, res) => {
        try {
          const {
            roomId,
            date,
            startTime,
            endTime,
            note,
            userEmail,
          } = req.body;

          if (
            !roomId ||
            !date ||
            !startTime ||
            !endTime ||
            !userEmail
          ) {
            return res
              .status(400)
              .send({
                success: false,
                message:
                  "Missing booking information",
              });
          }

          const room =
            await roomsCollection.findOne(
              {
                _id:
                  new ObjectId(
                    roomId
                  ),
              }
            );

          if (!room) {
            return res
              .status(404)
              .send({
                success: false,
                message:
                  "Room not found",
              });
          }

          // CONFLICT CHECK
          const conflict =
            await bookingsCollection.findOne(
              {
                roomId,
                date,
                status:
                  "confirmed",

                startTime:
                  {
                    $lt:
                      endTime,
                  },

                endTime: {
                  $gt:
                    startTime,
                },
              }
            );

          if (conflict) {
            return res
              .status(400)
              .send({
                success: false,
                message:
                  "Time slot already booked",
              });
          }

          const startHour =
            Number(
              startTime.split(
                ":"
              )[0]
            );

          const endHour =
            Number(
              endTime.split(
                ":"
              )[0]
            );

          const totalCost =
            (endHour -
              startHour) *
            room.hourlyRate;

          const booking =
            {
              roomId,
              userEmail,
              date,
              startTime,
              endTime,
              note:
                note || "",
              totalCost,
              status:
                "confirmed",
              createdAt:
                new Date(),
            };

          const result =
            await bookingsCollection.insertOne(
              booking
            );

          // UPDATE BOOKING COUNT
          await roomsCollection.updateOne(
            {
              _id:
                new ObjectId(
                  roomId
                ),
            },
            {
              $inc: {
                bookingCount: 1,
              },
            }
          );

          res.send({
            success: true,
            insertedId:
              result.insertedId,
          });
        } catch (error) {
          res
            .status(500)
            .send({
              success: false,
              message:
                error.message,
            });
        }
      }
    );

    // GET MY BOOKINGS
    app.get(
      "/api/bookings/my/:email",
      async (req, res) => {
        try {
          const {
            email,
          } = req.params;

          const bookings =
            await bookingsCollection
              .find({
                userEmail:
                  email,
              })
              .sort({
                createdAt: -1,
              })
              .toArray();

          const enrichedBookings =
            await Promise.all(
              bookings.map(
                async (
                  booking
                ) => {
                  const room =
                    await roomsCollection.findOne(
                      {
                        _id:
                          new ObjectId(
                            booking.roomId
                          ),
                      }
                    );

                  return {
                    ...booking,
                    room,
                  };
                }
              )
            );

          res.send(
            enrichedBookings
          );
        } catch (error) {
          res
            .status(500)
            .send({
              success: false,
              message:
                error.message,
            });
        }
      }
    );

    // CANCEL BOOKING
    app.patch(
      "/api/bookings/:id/cancel",
      async (req, res) => {
        try {
          const {
            id,
          } = req.params;

          const booking =
            await bookingsCollection.findOne(
              {
                _id:
                  new ObjectId(
                    id
                  ),
              }
            );

          if (!booking) {
            return res
              .status(404)
              .send({
                success: false,
                message:
                  "Booking not found",
              });
          }

          await bookingsCollection.updateOne(
            {
              _id:
                new ObjectId(
                  id
                ),
            },
            {
              $set: {
                status:
                  "cancelled",
              },
            }
          );

          // DECREASE BOOKING COUNT
          await roomsCollection.updateOne(
            {
              _id:
                new ObjectId(
                  booking.roomId
                ),
            },
            {
              $inc: {
                bookingCount: -1,
              },
            }
          );

          res.send({
            success: true,
            message:
              "Booking cancelled",
          });
        } catch (error) {
          res
            .status(500)
            .send({
              success: false,
              message:
                error.message,
            });
        }
      }
    );

    /*
    ========================================
    SERVER
    ========================================
    */

    app.listen(
      5000,
      () => {
        console.log(
          "🚀 Server running on port 5000"
        );
      }
    );
  } catch (error) {
    console.log(error);
  }
}

run();