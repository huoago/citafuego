// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @notice Records public issuance checkpoints. This registry creates no ERC-20 balances.
contract FitnessPointsCheckpoint {
    bytes32 private constant DOMAIN_TYPEHASH =
        keccak256("EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)");
    bytes32 private constant CHECKPOINT_TYPEHASH =
        keccak256("Checkpoint(uint256 previousSerial,bytes32 previousHead,uint256 serial,bytes32 head)");
    bytes32 private constant NAME_HASH = keccak256("CitaFuego Fitness Points");
    bytes32 private constant VERSION_HASH = keccak256("2");
    uint256 private constant MAX_S = 0x7fffffffffffffffffffffffffffffff5d576e7357a4501ddfe92f46681b20a0;

    uint256 public immutable threshold;
    uint256 public serial;
    bytes32 public head;
    mapping(address => bool) public validator;

    error InvalidConfiguration();
    error InvalidCheckpoint();
    error InvalidApproval();

    event CheckpointPublished(uint256 indexed serial, bytes32 indexed head, bytes32 previousHead);
    event ValidatorRegistered(address indexed validator);

    constructor(address[] memory validators, uint256 requiredApprovals) {
        if (validators.length < 3 || requiredApprovals <= validators.length / 2 || requiredApprovals > validators.length)
            revert InvalidConfiguration();
        for (uint256 i; i < validators.length; ++i) {
            address member = validators[i];
            if (member == address(0) || validator[member]) revert InvalidConfiguration();
            validator[member] = true;
            emit ValidatorRegistered(member);
        }
        threshold = requiredApprovals;
    }

    function approvalDigest(uint256 nextSerial, bytes32 nextHead) public view returns (bytes32) {
        bytes32 domain = keccak256(abi.encode(DOMAIN_TYPEHASH, NAME_HASH, VERSION_HASH, block.chainid, address(this)));
        bytes32 checkpoint = keccak256(abi.encode(CHECKPOINT_TYPEHASH, serial, head, nextSerial, nextHead));
        return keccak256(abi.encodePacked(hex"1901", domain, checkpoint));
    }

    /// @dev Independent signers must verify public receipts and sort approvals by signer address.
    function publish(uint256 nextSerial, bytes32 nextHead, bytes[] calldata approvals) external {
        if (nextSerial <= serial || nextSerial > 819200000000 || nextHead == bytes32(0)) revert InvalidCheckpoint();
        if (approvals.length != threshold) revert InvalidApproval();

        bytes32 digest = approvalDigest(nextSerial, nextHead);
        address previous;
        for (uint256 i; i < approvals.length; ++i) {
            bytes calldata approval = approvals[i];
            if (approval.length != 65) revert InvalidApproval();
            bytes32 r;
            bytes32 s;
            uint8 v;
            assembly {
                r := calldataload(approval.offset)
                s := calldataload(add(approval.offset, 32))
                v := byte(0, calldataload(add(approval.offset, 64)))
            }
            if (uint256(s) > MAX_S || (v != 27 && v != 28)) revert InvalidApproval();
            address signer = ecrecover(digest, v, r, s);
            if (signer <= previous || !validator[signer]) revert InvalidApproval();
            previous = signer;
        }
        bytes32 oldHead = head;
        serial = nextSerial;
        head = nextHead;
        emit CheckpointPublished(nextSerial, nextHead, oldHead);
    }
}
