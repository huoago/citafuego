# Fitness points public verification

The live points are site credits. PostgreSQL commits conquest rewards and palette redemptions. The testable Ethereum registry in this directory is a separate deployment artifact. No chain, contract address, signer keys, or token is configured for the live site.

## Verify the current issuance

Request `/api/fitness/points?after=0`. The public response includes the checkpoint serial, total issued units, head hash, and up to 100 receipts. Continue with `after` set to the last verified serial until reaching the original checkpoint serial. One point is 1,024 units. The original cap is one billion points. Signup, invitation, conquest, future reserve, and retirement each hold 200 million points. The first four calendar halvings retire 50 million unissued points apiece from the retirement pool.

Start with 64 lowercase zero characters. For v2 receipts, compute SHA-256 over the UTF-8 text `previous_hash:serial:units:commitment:pool:epoch` and compare its lowercase hex digest with `hash`. The initial reward amounts in units are 2,048 for signup, 4,096 for referral, and 65,536 for conquest. Divide by two to the power of the zero-based four-calendar-year epoch and round down. Historical v1 receipts have null pool and epoch. For them, hash `previous_hash:serial:units:commitment` and use the earlier conquest-only reward formula, `65536 / 2^floor((serial-1)/1024)`.

Compare the accumulated issuance, per-pool balances and terminal hash with the original checkpoint. V2 epoch boundaries use the UTC launch anniversary every four calendar years. Verify retirement as `min(epoch,4) * 50000000` points. Reserved and retired points do not mint balances. The commitments use salted account identifiers. GPS coordinates, account identifiers, and private redemptions are excluded from the public feed.

This check detects discrepancies against a head a verifier has retained. During the site-only phase the operator still controls verification of GPS activity and the ledger. An external signer cannot independently infer genuine physical activity from public commitments.

## Ethereum checkpoint

`FitnessPointsCheckpoint.sol` compiles with Solidity 0.8.24 or later. Deploy to a test chain first with at least three individually controlled validators and a strict majority quorum. Each validator should obtain the previous on-chain checkpoint, verify the next receipt prefix independently, and sign the EIP-712 checkpoint message with domain version 2. The domain binds the signatures to one chain and registry. Any relayer can submit the sorted approvals. Validators have no single-signer override.

A future transferable ERC-20 needs its own security review, independent activity attestation, public-network deployment, and an explicit policy for whether site credits can be claimed. The checkpoint registry does not mint tokens or publish player identities. It makes no promise of conversion, value, listing, or trading.
