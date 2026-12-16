// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Kettle} from "../src/Kettle.sol";

interface Vm {
    function startBroadcast() external;
    function stopBroadcast() external;
    function envAddress(string calldata name) external view returns (address);
}

/// Deploys Kettle. The signer comes from forge's own flags (--account <keystore> or --unlocked on a local node),
/// never from a private key in a file, an argument or the environment.
contract Deploy {
    Vm constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));

    function run() external returns (Kettle kettle) {
        address creator = vm.envAddress("KETTLE_CREATOR");
        vm.startBroadcast();
        kettle = new Kettle(creator);
        vm.stopBroadcast();
    }
}
