# ERC721 UX 101 (Sepolia)

Frontend dApp implementing the [**ERC721 UX 101** workshop](https://github.com/Elli610/Blockchain-101/tree/main/workshops/solidity/erc721-ux-101) from **`Elli610/Blockchain-101`** on **Ethereum Sepolia**.

Stack: **Vite + React + TypeScript + `viem`**, direct `window.ethereum` integration, and direct **WalletConnect v2** via `@walletconnect/ethereum-provider` (no `wagmi`, RainbowKit, or Web3Modal).

## Features

- **Wallet integration (from scratch)**: `window.ethereum` (`eth_requestAccounts`, `accountsChanged`, `chainChanged`), WalletConnect v2 QR modal, and **Switch to Sepolia** (`wallet_switchEthereumChain` with `wallet_addEthereumChain` fallback).
- **Evaluator integration**: `submitExercise()`, `ex1_claimedFakeBAYC()`, `ex2_boughtFakeNefturians()`, `ex3_claimedFakeMeebits()`, and live `TD-ERC721-UX-101` point balance.
- **UX polish**: transaction lifecycle banners & history (`signing` → `pending` → `confirmed` / `error`) with Sepolia Etherscan links, user-friendly revert handling, Mainnet ENS reverse resolution, IPFS multi-gateway fallback with timeout, metadata caching (`sessionStorage` + in-memory), lazy-loaded images, and responsive dark/light theme.

## Routes

| Route | Description |
| --- | --- |
| `/` | Dashboard, wallet connection, TD progress, and Evaluator validation buttons |
| `/chain-info` | Chain ID, latest Sepolia block, connected address/ENS, ETH balance, redirects to `/wrong-network` off Sepolia |
| `/wrong-network` | Wrong-network warning and **Switch to Sepolia** action |
| `/fakeBayc` | Collection name, `tokenCounter()`, `claimAToken()`, and `ex1` validation |
| `/fakeBayc/:tokenId` | Image + attributes (handles missing `name`/`description`), clean error for non-existent tokens |
| `/fakeBayc/gallery/:address` | All `FakeBAYC` tokens owned by `:address` with lazy-loaded images |
| `/fakeNefturians` | Current `tokenPrice()` in ETH, payable `buyAToken()`, and `ex2` validation |
| `/fakeNefturians/:address` | All `FakeNefturians` tokens owned by `:address` |
| `/fakeMeebits` | Live `tokensThatWereClaimed` check across the 100 `Elli610` Sepolia signatures, `claimAToken(tokenId, signature)`, and `ex3` validation |

## Run Locally

```shell
npm install
cp .env.example .env.local
npm run dev
# Open http://localhost:5173
```

## Build & Typecheck

```shell
npm run typecheck
npm run build
```

## Environment Variables (`.env.local`)

| Variable | Description |
| --- | --- |
| `VITE_SEPOLIA_RPC_URL` | Optional Alchemy/Infura HTTPS RPC URL for Sepolia (falls back to public RPC). |
| `VITE_MAINNET_RPC_URL` | Optional Mainnet RPC URL used only for ENS reverse resolution. |
| `VITE_WALLETCONNECT_PROJECT_ID` | Reown / WalletConnect Project ID for mobile QR connections. |

## Official Sepolia Addresses (`Elli610/Blockchain-101`)

- `TDToken`: `0x996BA4faE3a3c2d07aC780401B07E103553eAB92`
- `Evaluator`: `0xe446502701fA5808DB07D817B00B660fB5EA6bFB`
- `FakeBAYC`: `0x262fc337408995376b35f950e98b7fB60CF691f5`
- `FakeNefturians`: `0x4F4f92733eEEe8405764EaA6D2B7304B59642469`
- `FakeMeebits`: `0x589d269675BE36E4cFc3a4e04c9E5dad2ef2C4d6`
- `FakeMeebitsClaimer`: `0xA45C08F929dfEf9a2B3E9eB3A5f9728F594f215a`

Reference Solidity contracts live in `contracts/` and the 100 official Sepolia signatures live in `public/data/output-sig.json`.
