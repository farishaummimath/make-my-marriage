// Node's test runner isolates each file in a separate process.
const uri = process.env.TEST_MONGODB_URI;
if (uri && new URL(uri).pathname !== "/make_my_marriage_test")
  throw new Error("Use a dedicated make_my_marriage_test database");
if (uri) process.env.MONGODB_URI = uri;
else delete process.env.MONGODB_URI;
