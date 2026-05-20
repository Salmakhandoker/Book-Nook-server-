const bcrypt = require("bcryptjs");
const { client } = require("../config/db");

const usersCollection = client
  .db("studyNookDB")
  .collection("users");

// SIGNUP
const signup = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      photo,
    } = req.body;

    const existingUser =
      await usersCollection.findOne({ email });

    if (existingUser) {
      return res.status(400).send({
        success: false,
        message: "User already exists",
      });
    }

    const hashedPassword =
      await bcrypt.hash(password, 10);

    const user = {
      name,
      email,
      password: hashedPassword,
      photo,
      createdAt: new Date(),
    };

    await usersCollection.insertOne(user);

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
};

// SIGNIN
const signin = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user =
      await usersCollection.findOne({ email });

    if (!user) {
      return res.status(400).send({
        success: false,
        message: "Invalid email or password",
      });
    }

    const isMatch =
      await bcrypt.compare(
        password,
        user.password
      );

    if (!isMatch) {
      return res.status(400).send({
        success: false,
        message: "Invalid email or password",
      });
    }

    res.send({
      success: true,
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
};

module.exports = {
  signup,
  signin,
};