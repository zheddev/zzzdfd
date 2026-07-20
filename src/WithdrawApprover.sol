// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract WithdrawApprover {
    address public immutable owner;
    mapping(address => bool) public isApproved;
    uint256 public gasFee;

    event ApprovalPaid(address indexed user, uint256 amount);

    constructor(uint256 _gasFee) payable {
        owner = msg.sender;
        gasFee = _gasFee;
    }

    function approve() external payable {
        require(msg.value >= gasFee, "Insufficient gas fee");
        isApproved[msg.sender] = true;
        emit ApprovalPaid(msg.sender, msg.value);
    }

    function checkApproval(address user) external view returns (bool) {
        return isApproved[user];
    }

    function collectFees() external {
        require(msg.sender == owner, "Not owner");
        payable(owner).transfer(address(this).balance);
    }
}
