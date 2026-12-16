// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

/// @title Kettle, a fictional tip jar used to demonstrate Agency for Base. Not audited; never hold real funds with it.
contract Kettle {
    address public immutable creator;
    uint256 public tips;

    event Tipped(address indexed fan, uint256 amount, string note);
    event Withdrawn(address indexed creator, uint256 amount);

    error NotCreator();
    error EmptyTip();
    error NoteTooLong();
    error TransferFailed();

    constructor(address creator_) {
        creator = creator_;
    }

    function tip(string calldata note) external payable {
        if (msg.value == 0) revert EmptyTip();
        if (bytes(note).length > 140) revert NoteTooLong();
        tips += 1;
        emit Tipped(msg.sender, msg.value, note);
    }

    function withdraw() external {
        if (msg.sender != creator) revert NotCreator();
        uint256 amount = address(this).balance;
        emit Withdrawn(creator, amount);
        (bool ok, ) = creator.call{value: amount}("");
        if (!ok) revert TransferFailed();
    }
}
