import { encryption } from "./encryption";

test("change blob keeps location and person through encrypt/decrypt", async () => {
  await encryption.key("abcd");
  const blob = {
    name: "ATM",
    local_amount: 200,
    location: "Bangkok",
    person: "Juan",
  };
  const json = await encryption.encrypt(blob);
  const res = await encryption.decrypt(json);
  expect(Object.assign({}, { id: 1 }, res)).toMatchObject(blob);
  encryption.reset();
});
