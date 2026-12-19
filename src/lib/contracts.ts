import type { Address } from "viem";
import { parseAbi } from "viem";

export const SEPOLIA_CHAIN_ID = 11155111;
export const SEPOLIA_CHAIN_ID_HEX = "0xaa36a7";
export const SEPOLIA_ETHERSCAN = "https://sepolia.etherscan.io";

export const ADD_SEPOLIA_PARAMS = {
  chainId: SEPOLIA_CHAIN_ID_HEX,
  chainName: "Ethereum Sepolia",
  nativeCurrency: { name: "Sepolia Ether", symbol: "ETH", decimals: 18 },
  rpcUrls: ["https://ethereum-sepolia-rpc.publicnode.com"],
  blockExplorerUrls: [SEPOLIA_ETHERSCAN],
};

// Official Elli610/Blockchain-101 Ethereum Sepolia addresses
export const CONTRACTS: Record<
  "tdToken" | "evaluator" | "fakeBayc" | "fakeNefturians" | "fakeMeebits" | "fakeMeebitsClaimer",
  Address
> = {
  tdToken: "0x996BA4faE3a3c2d07aC780401B07E103553eAB92",
  evaluator: "0xe446502701fA5808DB07D817B00B660fB5EA6bFB",
  fakeBayc: "0x262fc337408995376b35f950e98b7fB60CF691f5",
  fakeNefturians: "0x4F4f92733eEEe8405764EaA6D2B7304B59642469",
  fakeMeebits: "0x589d269675BE36E4cFc3a4e04c9E5dad2ef2C4d6",
  fakeMeebitsClaimer: "0xA45C08F929dfEf9a2B3E9eB3A5f9728F594f215a",
};

export const tdTokenAbi = parseAbi([
  "function balanceOf(address account) view returns (uint256)",
  "function decimals() view returns (uint8)",
  "function symbol() view returns (string)",
  "function name() view returns (string)",
]);

export const evaluatorAbi = parseAbi([
  "function hasSubmitted(address student) view returns (bool)",
  "function exerciseProgression(address student, uint256 exerciseId) view returns (bool)",
  "function submitExercise()",
  "function ex1_claimedFakeBAYC()",
  "function ex2_boughtFakeNefturians()",
  "function ex3_claimedFakeMeebits()",
]);

export const fakeBaycAbi = parseAbi([
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function tokenCounter() view returns (uint256)",
  "function tokenURI(uint256 tokenId) view returns (string)",
  "function balanceOf(address owner) view returns (uint256)",
  "function tokenOfOwnerByIndex(address owner, uint256 index) view returns (uint256)",
  "function ownerOf(uint256 tokenId) view returns (address)",
  "function claimAToken()",
]);

export const fakeNefturiansAbi = parseAbi([
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function tokenCounter() view returns (uint256)",
  "function tokenPrice() view returns (uint256)",
  "function tokenURI(uint256 tokenId) view returns (string)",
  "function balanceOf(address owner) view returns (uint256)",
  "function tokenOfOwnerByIndex(address owner, uint256 index) view returns (uint256)",
  "function buyAToken() payable",
]);

export const fakeMeebitsAbi = parseAbi([
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function balanceOf(address owner) view returns (uint256)",
  "function ownerOf(uint256 tokenId) view returns (address)",
  "function tokenURI(uint256 tokenId) view returns (string)",
]);

export const fakeMeebitsClaimerAbi = parseAbi([
  "function maxTokenId() view returns (uint256)",
  "function tokensThatWereClaimed(uint256 tokenId) view returns (bool)",
  "function claimAToken(uint256 _tokenToClaim, bytes _signature) payable",
]);

export function txExplorerUrl(hash: string): string {
  return `${SEPOLIA_ETHERSCAN}/tx/${hash}`;
}

export function addressExplorerUrl(address: string): string {
  return `${SEPOLIA_ETHERSCAN}/address/${address}`;
}

export function shortAddress(address: string): string {
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}
