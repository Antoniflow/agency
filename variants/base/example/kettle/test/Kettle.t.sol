// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Kettle} from "../src/Kettle.sol";

interface Vm {
    function deal(address who, uint256 amount) external;
    function prank(address who) external;
    function expectRevert(bytes4 selector) external;
}

/// Forge test without forge-std, so the example needs no dependency.
contract KettleTest {
    Vm constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));
    Kettle kettle;
    address creator = address(0xC0FFEE);
    address fan = address(0xFA9);

    function setUp() public {
        kettle = new Kettle(creator);
        vm.deal(fan, 1 ether);
    }

    function test_tipCountsAndHolds() public {
        vm.prank(fan);
        kettle.tip{value: 0.01 ether}("great episode");
        require(kettle.tips() == 1, "one tip");
        require(address(kettle).balance == 0.01 ether, "held");
    }

    function test_emptyTipReverts() public {
        vm.prank(fan);
        vm.expectRevert(Kettle.EmptyTip.selector);
        kettle.tip("nothing");
    }

    function test_onlyCreatorWithdraws() public {
        vm.prank(fan);
        kettle.tip{value: 0.01 ether}("hi");
        vm.prank(fan);
        vm.expectRevert(Kettle.NotCreator.selector);
        kettle.withdraw();
        vm.prank(creator);
        kettle.withdraw();
        require(creator.balance == 0.01 ether, "paid out");
    }
}
