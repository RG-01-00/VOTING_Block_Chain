const StudentRegistry = artifacts.require("StudentRegistry");
const Voting = artifacts.require("Voting");

module.exports = async function (deployer) {
  await deployer.deploy(StudentRegistry);
  const studentRegistry = await StudentRegistry.deployed();

  await deployer.deploy(Voting, studentRegistry.address);
  const voting = await Voting.deployed();

  console.log("====================================================");
  console.log("VoteChain Smart Contracts Deployed");
  console.log("StudentRegistry Address:", studentRegistry.address);
  console.log("Voting Address:         ", voting.address);
  console.log("====================================================");
};
