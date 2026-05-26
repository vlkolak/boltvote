// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
contract BoltVote {
  struct Proposal { address proposer; string title; string desc; uint256 yea; uint256 nay; uint256 endAt; }
  Proposal[] public proposals;
  mapping(uint256 => mapping(address => bool)) public voted;
  event Proposed(uint256 indexed id, string title);
  event Voted(uint256 indexed id, address voter, bool support);
  function propose(string calldata title, string calldata desc, uint256 duration) external returns (uint256) {
    uint256 id = proposals.length;
    proposals.push(Proposal(msg.sender, title, desc, 0, 0, block.timestamp + duration));
    emit Proposed(id, title); return id;
  }
  function vote(uint256 id, bool support) external {
    require(id < proposals.length && !voted[id][msg.sender] && block.timestamp < proposals[id].endAt, "invalid");
    voted[id][msg.sender] = true;
    if (support) proposals[id].yea++; else proposals[id].nay++;
    emit Voted(id, msg.sender, support);
  }
  function getProposal(uint256 id) external view returns (Proposal memory) { return proposals[id]; }
  function totalProposals() external view returns (uint256) { return proposals.length; }
}