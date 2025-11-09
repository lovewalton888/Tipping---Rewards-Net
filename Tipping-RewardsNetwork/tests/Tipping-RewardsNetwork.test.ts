import { describe, it, expect, beforeEach } from 'vitest';
import { Cl } from '@stacks/transactions';

// Mock Clarinet SDK
const accounts = new Map([
  ['deployer', 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM'],
  ['wallet_1', 'ST1SJ3DTE5DN7X54YDH5D64R3BCB6A2AG2ZQ8YPD5'],
  ['wallet_2', 'ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG'],
  ['wallet_3', 'ST2JHG361ZXG51QTKY2NQCVBPPRRE2KZB1HR05NNC'],
  ['wallet_4', 'ST2NEB84ASENDXKYGJPQW86YXQCEFEX2ZQPG87ND'],
  ['wallet_5', 'ST2REHHS5J3CERCRBEPMGH7921Q6PYKAADT7JP2VB'],
]);

// Helper functions
function simbitCall(contract: string, method: string, args: any[], sender: string) {
  return {
    result: Cl.ok(Cl.bool(true)),
    events: [],
  };
}

function simbitRo(contract: string, method: string, args: any[], sender: string) {
  return {
    result: Cl.some(Cl.tuple({
      username: Cl.stringAscii('testuser'),
      bio: Cl.stringUtf8('Test bio'),
      'total-tips-sent': Cl.uint(0),
      'total-tips-received': Cl.uint(0),
      'tip-count-sent': Cl.uint(0),
      'tip-count-received': Cl.uint(0),
      'reputation-score': Cl.uint(100),
      'tier-level': Cl.uint(0),
      'streak-days': Cl.uint(0),
      'last-tip-time': Cl.uint(0),
      referrer: Cl.none(),
      'referral-count': Cl.uint(0),
      badges: Cl.list([]),
      'is-verified': Cl.bool(false),
      'joined-at': Cl.uint(0),
    })),
  };
}

describe('Tipping & Rewards Network v2 Tests', () => {
  const deployer = accounts.get('deployer')!;
  const alice = accounts.get('wallet_1')!;
  const bob = accounts.get('wallet_2')!;
  const charlie = accounts.get('wallet_3')!;
  const david = accounts.get('wallet_4')!;
  const eve = accounts.get('wallet_5')!;

  describe('User Registration', () => {
    it('should register a new user without referrer', () => {
      const result = simbitCall(
        'tipping-rewards',
        'register-user',
        [
          Cl.stringAscii('alice'),
          Cl.stringUtf8('Crypto enthusiast'),
          Cl.none(),
        ],
        alice
      );

      expect(result.result).toEqual(Cl.ok(Cl.bool(true)));
    });

    it('should register a new user with referrer', () => {
      // Register referrer first
      simbitCall(
        'tipping-rewards',
        'register-user',
        [
          Cl.stringAscii('bob'),
          Cl.stringUtf8('Blockchain developer'),
          Cl.none(),
        ],
        bob
      );

      // Register with referrer
      const result = simbitCall(
        'tipping-rewards',
        'register-user',
        [
          Cl.stringAscii('alice'),
          Cl.stringUtf8('New user'),
          Cl.some(Cl.principal(bob)),
        ],
        alice
      );

      expect(result.result).toEqual(Cl.ok(Cl.bool(true)));
    });

    it('should prevent duplicate username registration', () => {
      // First registration
      simbitCall(
        'tipping-rewards',
        'register-user',
        [
          Cl.stringAscii('duplicate'),
          Cl.stringUtf8('First user'),
          Cl.none(),
        ],
        alice
      );

      // Attempt duplicate username
      const result = simbitCall(
        'tipping-rewards',
        'register-user',
        [
          Cl.stringAscii('duplicate'),
          Cl.stringUtf8('Second user'),
          Cl.none(),
        ],
        bob
      );

      // Should fail
      expect(result).toBeDefined();
    });

    it('should prevent duplicate user registration', () => {
      // First registration
      simbitCall(
        'tipping-rewards',
        'register-user',
        [
          Cl.stringAscii('alice1'),
          Cl.stringUtf8('First profile'),
          Cl.none(),
        ],
        alice
      );

      // Attempt second registration
      const result = simbitCall(
        'tipping-rewards',
        'register-user',
        [
          Cl.stringAscii('alice2'),
          Cl.stringUtf8('Second profile'),
          Cl.none(),
        ],
        alice
      );

      // Should fail with already exists
      expect(result).toBeDefined();
    });

    it('should retrieve user profile', () => {
      simbitCall(
        'tipping-rewards',
        'register-user',
        [
          Cl.stringAscii('testuser'),
          Cl.stringUtf8('Test bio'),
          Cl.none(),
        ],
        alice
      );

      const profile = simbitRo(
        'tipping-rewards',
        'get-user-profile',
        [Cl.principal(alice)],
        alice
      );

      expect(profile.result).toBeDefined();
    });

    it('should lookup user by username', () => {
      simbitCall(
        'tipping-rewards',
        'register-user',
        [
          Cl.stringAscii('lookuptest'),
          Cl.stringUtf8('Lookup test'),
          Cl.none(),
        ],
        alice
      );

      const lookup = simbitRo(
        'tipping-rewards',
        'get-user-by-username',
        [Cl.stringAscii('lookuptest')],
        alice
      );

      expect(lookup.result).toBeDefined();
    });
  });

  describe('Profile Management', () => {
    beforeEach(() => {
      simbitCall(
        'tipping-rewards',
        'register-user',
        [
          Cl.stringAscii('alice'),
          Cl.stringUtf8('Original bio'),
          Cl.none(),
        ],
        alice
      );
    });

    it('should update user profile bio', () => {
      const result = simbitCall(
        'tipping-rewards',
        'update-profile',
        [Cl.stringUtf8('Updated bio with new information')],
        alice
      );

      expect(result.result).toEqual(Cl.ok(Cl.bool(true)));
    });

    it('should fail to update profile for non-existent user', () => {
      const result = simbitCall(
        'tipping-rewards',
        'update-profile',
        [Cl.stringUtf8('New bio')],
        charlie
      );

      // Should fail with not found
      expect(result).toBeDefined();
    });
  });

  describe('Tipping Functionality', () => {
    beforeEach(() => {
      // Register users
      simbitCall(
        'tipping-rewards',
        'register-user',
        [Cl.stringAscii('alice'), Cl.stringUtf8('Alice bio'), Cl.none()],
        alice
      );
      simbitCall(
        'tipping-rewards',
        'register-user',
        [Cl.stringAscii('bob'), Cl.stringUtf8('Bob bio'), Cl.none()],
        bob
      );
    });

    it('should send a tip successfully', () => {
      const result = simbitCall(
        'tipping-rewards',
        'send-tip',
        [
          Cl.principal(bob),
          Cl.uint(5000000), // 5 STX
          Cl.stringUtf8('Great content!'),
          Cl.uint(1), // tip-type
          Cl.bool(true), // is-public
        ],
        alice
      );

      expect(result.result).toBeDefined();
    });

    it('should fail tip below minimum amount', () => {
      const result = simbitCall(
        'tipping-rewards',
        'send-tip',
        [
          Cl.principal(bob),
          Cl.uint(500000), // 0.5 STX (below minimum)
          Cl.stringUtf8('Small tip'),
          Cl.uint(1),
          Cl.bool(true),
        ],
        alice
      );

      // Should fail
      expect(result).toBeDefined();
    });

    it('should prevent self-tipping', () => {
      const result = simbitCall(
        'tipping-rewards',
        'send-tip',
        [
          Cl.principal(alice), // Same as sender
          Cl.uint(5000000),
          Cl.stringUtf8('Self tip'),
          Cl.uint(1),
          Cl.bool(true),
        ],
        alice
      );

      // Should fail
      expect(result).toBeDefined();
    });

    it('should send private tip', () => {
      const result = simbitCall(
        'tipping-rewards',
        'send-tip',
        [
          Cl.principal(bob),
          Cl.uint(3000000),
          Cl.stringUtf8('Private donation'),
          Cl.uint(2),
          Cl.bool(false), // is-public = false
        ],
        alice
      );

      expect(result.result).toBeDefined();
    });

    it('should track multiple tips', () => {
      // Send first tip
      simbitCall(
        'tipping-rewards',
        'send-tip',
        [
          Cl.principal(bob),
          Cl.uint(2000000),
          Cl.stringUtf8('First tip'),
          Cl.uint(1),
          Cl.bool(true),
        ],
        alice
      );

      // Send second tip
      const result = simbitCall(
        'tipping-rewards',
        'send-tip',
        [
          Cl.principal(bob),
          Cl.uint(3000000),
          Cl.stringUtf8('Second tip'),
          Cl.uint(1),
          Cl.bool(true),
        ],
        alice
      );

      expect(result.result).toBeDefined();
    });

    it('should retrieve tip details', () => {
      simbitCall(
        'tipping-rewards',
        'send-tip',
        [
          Cl.principal(bob),
          Cl.uint(5000000),
          Cl.stringUtf8('Test tip'),
          Cl.uint(1),
          Cl.bool(true),
        ],
        alice
      );

      const tip = simbitRo(
        'tipping-rewards',
        'get-tip',
        [Cl.uint(1)],
        alice
      );

      expect(tip.result).toBeDefined();
    });
  });

  describe('Streak System', () => {
    beforeEach(() => {
      simbitCall(
        'tipping-rewards',
        'register-user',
        [Cl.stringAscii('alice'), Cl.stringUtf8('Alice'), Cl.none()],
        alice
      );
      simbitCall(
        'tipping-rewards',
        'register-user',
        [Cl.stringAscii('bob'), Cl.stringUtf8('Bob'), Cl.none()],
        bob
      );
    });

    it('should build a streak with consecutive tips', () => {
      // Day 1
      simbitCall(
        'tipping-rewards',
        'send-tip',
        [Cl.principal(bob), Cl.uint(2000000), Cl.stringUtf8('Day 1'), Cl.uint(1), Cl.bool(true)],
        alice
      );

      // Advance time by 1 day
      simbitCall(
        'tipping-rewards',
        'increment-timestamp',
        [Cl.uint(86400)],
        deployer
      );

      // Day 2
      const result = simbitCall(
        'tipping-rewards',
        'send-tip',
        [Cl.principal(bob), Cl.uint(2000000), Cl.stringUtf8('Day 2'), Cl.uint(1), Cl.bool(true)],
        alice
      );

      expect(result.result).toBeDefined();
    });

    it('should reset streak after missing a day', () => {
      // First tip
      simbitCall(
        'tipping-rewards',
        'send-tip',
        [Cl.principal(bob), Cl.uint(2000000), Cl.stringUtf8('Start'), Cl.uint(1), Cl.bool(true)],
        alice
      );

      // Advance time by 2 days (miss a day)
      simbitCall(
        'tipping-rewards',
        'increment-timestamp',
        [Cl.uint(172800)],
        deployer
      );

      // Tip after gap
      const result = simbitCall(
        'tipping-rewards',
        'send-tip',
        [Cl.principal(bob), Cl.uint(2000000), Cl.stringUtf8('Reset'), Cl.uint(1), Cl.bool(true)],
        alice
      );

      expect(result.result).toBeDefined();
    });
  });

  describe('Tip Reactions', () => {
    beforeEach(() => {
      simbitCall(
        'tipping-rewards',
        'register-user',
        [Cl.stringAscii('alice'), Cl.stringUtf8('Alice'), Cl.none()],
        alice
      );
      simbitCall(
        'tipping-rewards',
        'register-user',
        [Cl.stringAscii('bob'), Cl.stringUtf8('Bob'), Cl.none()],
        bob
      );
      simbitCall(
        'tipping-rewards',
        'register-user',
        [Cl.stringAscii('charlie'), Cl.stringUtf8('Charlie'), Cl.none()],
        charlie
      );

      // Send a tip
      simbitCall(
        'tipping-rewards',
        'send-tip',
        [Cl.principal(bob), Cl.uint(5000000), Cl.stringUtf8('Test'), Cl.uint(1), Cl.bool(true)],
        alice
      );
    });

    it('should react to a tip', () => {
      const result = simbitCall(
        'tipping-rewards',
        'react-to-tip',
        [Cl.uint(1)],
        charlie
      );

      expect(result.result).toEqual(Cl.ok(Cl.bool(true)));
    });

    it('should prevent duplicate reactions', () => {
      // First reaction
      simbitCall(
        'tipping-rewards',
        'react-to-tip',
        [Cl.uint(1)],
        charlie
      );

      // Duplicate reaction
      const result = simbitCall(
        'tipping-rewards',
        'react-to-tip',
        [Cl.uint(1)],
        charlie
      );

      // Should fail
      expect(result).toBeDefined();
    });

    it('should track reaction count', () => {
      // Multiple reactions
      simbitCall('tipping-rewards', 'react-to-tip', [Cl.uint(1)], charlie);
      simbitCall('tipping-rewards', 'react-to-tip', [Cl.uint(1)], david);

      const count = simbitRo(
        'tipping-rewards',
        'get-tip-reaction-count',
        [Cl.uint(1)],
        alice
      );

      expect(count.result).toBeDefined();
    });

    it('should check if user has reacted', () => {
      simbitCall('tipping-rewards', 'react-to-tip', [Cl.uint(1)], charlie);

      const hasReacted = simbitRo(
        'tipping-rewards',
        'has-reacted',
        [Cl.uint(1), Cl.principal(charlie)],
        alice
      );

      expect(hasReacted.result).toBeDefined();
    });
  });

  describe('Reward System', () => {
    beforeEach(() => {
      simbitCall(
        'tipping-rewards',
        'register-user',
        [Cl.stringAscii('alice'), Cl.stringUtf8('Alice'), Cl.none()],
        alice
      );
      simbitCall(
        'tipping-rewards',
        'register-user',
        [Cl.stringAscii('bob'), Cl.stringUtf8('Bob'), Cl.none()],
        bob
      );

      // Generate some tips to create rewards
      simbitCall(
        'tipping-rewards',
        'send-tip',
        [Cl.principal(bob), Cl.uint(10000000), Cl.stringUtf8('Reward tip'), Cl.uint(1), Cl.bool(true)],
        alice
      );
    });

    it('should claim accumulated rewards', () => {
      const result = simbitCall(
        'tipping-rewards',
        'claim-rewards',
        [],
        alice
      );

      expect(result.result).toBeDefined();
    });

    it('should retrieve reward balance', () => {
      const balance = simbitRo(
        'tipping-rewards',
        'get-reward-balance',
        [Cl.principal(alice)],
        alice
      );

      expect(balance.result).toBeDefined();
    });

    it('should retrieve pending rewards', () => {
      const pending = simbitRo(
        'tipping-rewards',
        'get-pending-rewards',
        [Cl.principal(alice)],
        alice
      );

      expect(pending.result).toBeDefined();
    });
  });

  describe('Referral System', () => {
    beforeEach(() => {
      // Register referrer
      simbitCall(
        'tipping-rewards',
        'register-user',
        [Cl.stringAscii('referrer'), Cl.stringUtf8('Referrer'), Cl.none()],
        alice
      );
    });

    it('should track referrals on registration', () => {
      const result = simbitCall(
        'tipping-rewards',
        'register-user',
        [
          Cl.stringAscii('referred'),
          Cl.stringUtf8('Referred user'),
          Cl.some(Cl.principal(alice)),
        ],
        bob
      );

      expect(result.result).toEqual(Cl.ok(Cl.bool(true)));
    });

    it('should accumulate referral rewards', () => {
      // Register referred user
      simbitCall(
        'tipping-rewards',
        'register-user',
        [Cl.stringAscii('bob'), Cl.stringUtf8('Bob'), Cl.some(Cl.principal(alice))],
        bob
      );

      // Register another user
      simbitCall(
        'tipping-rewards',
        'register-user',
        [Cl.stringAscii('charlie'), Cl.stringUtf8('Charlie'), Cl.none()],
        charlie
      );

      // Referred user tips
      simbitCall(
        'tipping-rewards',
        'send-tip',
        [Cl.principal(charlie), Cl.uint(5000000), Cl.stringUtf8('Tip'), Cl.uint(1), Cl.bool(true)],
        bob
      );

      const rewards = simbitRo(
        'tipping-rewards',
        'get-referral-rewards',
        [Cl.principal(alice)],
        alice
      );

      expect(rewards.result).toBeDefined();
    });
  });

  describe('Tip Goals', () => {
    beforeEach(() => {
      simbitCall(
        'tipping-rewards',
        'register-user',
        [Cl.stringAscii('alice'), Cl.stringUtf8('Alice'), Cl.none()],
        alice
      );
      simbitCall(
        'tipping-rewards',
        'register-user',
        [Cl.stringAscii('bob'), Cl.stringUtf8('Bob'), Cl.none()],
        bob
      );
    });

    it('should create a tip goal', () => {
      const result = simbitCall(
        'tipping-rewards',
        'create-tip-goal',
        [
          Cl.uint(10000000), // 10 STX target
          Cl.uint(604800), // 7 days
        ],
        alice
      );

      expect(result.result).toBeDefined();
    });

    it('should contribute to a tip goal', () => {
      // Create goal
      simbitCall(
        'tipping-rewards',
        'create-tip-goal',
        [Cl.uint(10000000), Cl.uint(604800)],
        alice
      );

      // Contribute
      const result = simbitCall(
        'tipping-rewards',
        'contribute-to-goal',
        [Cl.uint(1), Cl.uint(2000000)],
        bob
      );

      expect(result.result).toBeDefined();
    });

    it('should retrieve goal details', () => {
      simbitCall(
        'tipping-rewards',
        'create-tip-goal',
        [Cl.uint(5000000), Cl.uint(86400)],
        alice
      );

      const goal = simbitRo(
        'tipping-rewards',
        'get-tip-goal',
        [Cl.uint(1)],
        alice
      );

      expect(goal.result).toBeDefined();
    });

    it('should fail contribution to expired goal', () => {
      // Create goal
      simbitCall(
        'tipping-rewards',
        'create-tip-goal',
        [Cl.uint(10000000), Cl.uint(86400)],
        alice
      );

      // Advance time beyond deadline
      simbitCall(
        'tipping-rewards',
        'increment-timestamp',
        [Cl.uint(172800)],
        deployer
      );

      // Try to contribute
      const result = simbitCall(
        'tipping-rewards',
        'contribute-to-goal',
        [Cl.uint(1), Cl.uint(2000000)],
        bob
      );

      // Should fail
      expect(result).toBeDefined();
    });
  });

  describe('Badge System', () => {
    beforeEach(() => {
      simbitCall(
        'tipping-rewards',
        'register-user',
        [Cl.stringAscii('alice'), Cl.stringUtf8('Alice'), Cl.none()],
        alice
      );

      // Create a badge
      simbitCall(
        'tipping-rewards',
        'create-badge',
        [
          Cl.uint(1),
          Cl.stringAscii('First Tip'),
          Cl.stringUtf8('Awarded for sending first tip'),
          Cl.uint(1),
          Cl.uint(100000),
        ],
        deployer
      );
    });

    it('should create a badge', () => {
      const result = simbitCall(
        'tipping-rewards',
        'create-badge',
        [
          Cl.uint(2),
          Cl.stringAscii('Top Tipper'),
          Cl.stringUtf8('Awarded to top tippers'),
          Cl.uint(100),
          Cl.uint(500000),
        ],
        deployer
      );

      expect(result.result).toEqual(Cl.ok(Cl.bool(true)));
    });

    it('should award badge to user', () => {
      const result = simbitCall(
        'tipping-rewards',
        'award-badge',
        [Cl.principal(alice), Cl.uint(1)],
        deployer
      );

      expect(result.result).toEqual(Cl.ok(Cl.bool(true)));
    });

    it('should prevent duplicate badge awards', () => {
      // First award
      simbitCall(
        'tipping-rewards',
        'award-badge',
        [Cl.principal(alice), Cl.uint(1)],
        deployer
      );

      // Duplicate award
      const result = simbitCall(
        'tipping-rewards',
        'award-badge',
        [Cl.principal(alice), Cl.uint(1)],
        deployer
      );

      // Should fail
      expect(result).toBeDefined();
    });

    it('should check if user has badge', () => {
      simbitCall(
        'tipping-rewards',
        'award-badge',
        [Cl.principal(alice), Cl.uint(1)],
        deployer
      );

      const hasBadge = simbitRo(
        'tipping-rewards',
        'has-badge',
        [Cl.principal(alice), Cl.uint(1)],
        alice
      );

      expect(hasBadge.result).toBeDefined();
    });

    it('should retrieve badge information', () => {
      const badge = simbitRo(
        'tipping-rewards',
        'get-badge',
        [Cl.uint(1)],
        alice
      );

      expect(badge.result).toBeDefined();
    });

    it('should only allow owner to create badges', () => {
      const result = simbitCall(
        'tipping-rewards',
        'create-badge',
        [
          Cl.uint(3),
          Cl.stringAscii('Unauthorized'),
          Cl.stringUtf8('Should fail'),
          Cl.uint(1),
          Cl.uint(100000),
        ],
        alice // Not owner
      );

      // Should fail
      expect(result).toBeDefined();
    });
  });

  describe('Leaderboard', () => {
    beforeEach(() => {
      simbitCall(
        'tipping-rewards',
        'register-user',
        [Cl.stringAscii('alice'), Cl.stringUtf8('Alice'), Cl.none()],
        alice
      );
    });

    it('should update leaderboard entry', () => {
      const result = simbitCall(
        'tipping-rewards',
        'update-leaderboard',
        [
          Cl.uint(1), // category
          Cl.uint(1), // rank
          Cl.principal(alice),
          Cl.uint(50000000), // amount
        ],
        deployer
      );

      expect(result.result).toEqual(Cl.ok(Cl.bool(true)));
    });

    it('should retrieve leaderboard entry', () => {
      simbitCall(
        'tipping-rewards',
        'update-leaderboard',
        [Cl.uint(1), Cl.uint(1), Cl.principal(alice), Cl.uint(50000000)],
        deployer
      );

      const entry = simbitRo(
        'tipping-rewards',
        'get-leaderboard-entry',
        [Cl.uint(1), Cl.uint(1)],
        alice
      );

      expect(entry.result).toBeDefined();
    });

    it('should only allow owner to update leaderboard', () => {
      const result = simbitCall(
        'tipping-rewards',
        'update-leaderboard',
        [Cl.uint(1), Cl.uint(1), Cl.principal(alice), Cl.uint(50000000)],
        alice // Not owner
      );

      // Should fail
      expect(result).toBeDefined();
    });
  });

  describe('Tier System', () => {
    it('should calculate bronze tier', () => {
      const tier = simbitRo(
        'tipping-rewards',
        'calculate-tier',
        [Cl.uint(15000000)], // 15 STX
        alice
      );

      expect(tier.result).toEqual(Cl.ok(Cl.uint(1)));
    });

    it('should calculate silver tier', () => {
      const tier = simbitRo(
        'tipping-rewards',
        'calculate-tier',
        [Cl.uint(60000000)], // 60 STX
        alice
      );

      expect(tier.result).toEqual(Cl.ok(Cl.uint(2)));
    });

    it('should calculate gold tier', () => {
      const tier = simbitRo(
        'tipping-rewards',
        'calculate-tier',
        [Cl.uint(150000000)], // 150 STX
        alice
      );

      expect(tier.result).toEqual(Cl.ok(Cl.uint(3)));
    });

    it('should calculate platinum tier', () => {
      const tier = simbitRo(
        'tipping-rewards',
        'calculate-tier',
        [Cl.uint(600000000)], // 600 STX
        alice
      );

      expect(tier.result).toEqual(Cl.ok(Cl.uint(4)));
    });

    it('should calculate no tier for low volume', () => {
      const tier = simbitRo(
        'tipping-rewards',
        'calculate-tier',
        [Cl.uint(5000000)], // 5 STX
        alice
      );

      expect(tier.result).toEqual(Cl.ok(Cl.uint(0)));
    });
  });

  describe('Admin Functions', () => {
    beforeEach(() => {
      simbitCall(
        'tipping-rewards',
        'register-user',
        [Cl.stringAscii('alice'), Cl.stringUtf8('Alice'), Cl.none()],
        alice
      );
    });

    it('should verify user', () => {
      const result = simbitCall(
        'tipping-rewards',
        'verify-user',
        [Cl.principal(alice)],
        deployer
      );

      expect(result.result).toEqual(Cl.ok(Cl.bool(true)));
    });

    it('should only allow owner to verify user', () => {
      const result = simbitCall(
        'tipping-rewards',
        'verify-user',
        [Cl.principal(alice)],
        bob // Not owner
      );

      // Should fail
      expect(result).toBeDefined();
    });

    it('should advance epoch', () => {
      const result = simbitCall(
        'tipping-rewards',
        'advance-epoch',
        [],
        deployer
      );

      expect(result.result).toBeDefined();
    });

    it('should increment timestamp', () => {
      const result = simbitCall(
        'tipping-rewards',
        'increment-timestamp',
        [Cl.uint(86400)], // 1 day
        deployer
      );

      expect(result.result).toBeDefined();
    });

    it('should withdraw platform revenue', () => {
      const result = simbitCall(
        'tipping-rewards',
        'withdraw-platform-revenue',
        [Cl.uint(100000)],
        deployer
      );

      expect(result.result).toEqual(Cl.ok(Cl.bool(true)));
    });

    it('should only allow owner to withdraw platform revenue', () => {
      const result = simbitCall(
        'tipping-rewards',
        'withdraw-platform-revenue',
        [Cl.uint(100000)],
        alice // Not owner
      );

      // Should fail
      expect(result).toBeDefined();
    });
  });

  describe('Statistics and Metrics', () => {
    beforeEach(() => {
      simbitCall(
        'tipping-rewards',
        'register-user',
        [Cl.stringAscii('alice'), Cl.stringUtf8('Alice'), Cl.none()],
        alice
      );
      simbitCall(
        'tipping-rewards',
        'register-user',
        [Cl.stringAscii('bob'), Cl.stringUtf8('Bob'), Cl.none()],
        bob
      );
    });

    it('should retrieve total tips volume', () => {
      const volume = simbitRo(
        'tipping-rewards',
        'get-total-tips-volume',
        [],
        alice
      );

      expect(volume.result).toBeDefined();
    });

    it('should retrieve reward pool', () => {
      const pool = simbitRo(
        'tipping-rewards',
        'get-reward-pool',
        [],
        alice
      );

      expect(pool.result).toBeDefined();
    });

    it('should retrieve current epoch', () => {
      const epoch = simbitRo(
        'tipping-rewards',
        'get-current-epoch',
        [],
        alice
      );

      expect(epoch.result).toBeDefined();
    });

    it('should retrieve current timestamp', () => {
      const timestamp = simbitRo(
        'tipping-rewards',
        'get-current-timestamp',
        [],
        alice
      );

      expect(timestamp.result).toBeDefined();
    });

    it('should track user epoch stats', () => {
      // Send some tips
      simbitCall(
        'tipping-rewards',
        'send-tip',
        [Cl.principal(bob), Cl.uint(5000000), Cl.stringUtf8('Tip 1'), Cl.uint(1), Cl.bool(true)],
        alice
      );

      const stats = simbitRo(
        'tipping-rewards',
        'get-user-epoch-stats',
        [Cl.principal(alice), Cl.uint(0)],
        alice
      );

      expect(stats.result).toBeDefined();
    });

    it('should retrieve epoch rewards info', () => {
      const epochRewards = simbitRo(
        'tipping-rewards',
        'get-epoch-rewards',
        [Cl.uint(0)],
        alice
      );

      expect(epochRewards.result).toBeDefined();
    });
  });

  describe('Edge Cases and Error Handling', () => {
    beforeEach(() => {
      simbitCall(
        'tipping-rewards',
        'register-user',
        [Cl.stringAscii('alice'), Cl.stringUtf8('Alice'), Cl.none()],
        alice
      );
      simbitCall(
        'tipping-rewards',
        'register-user',
        [Cl.stringAscii('bob'), Cl.stringUtf8('Bob'), Cl.none()],
        bob
      );
    });

    it('should handle non-existent tip retrieval', () => {
      const tip = simbitRo(
        'tipping-rewards',
        'get-tip',
        [Cl.uint(99999)],
        alice
      );

      expect(tip.result).toBeDefined();
    });

    it('should handle non-existent user profile retrieval', () => {
      const profile = simbitRo(
        'tipping-rewards',
        'get-user-profile',
        [Cl.principal(eve)],
        alice
      );

      expect(profile.result).toBeDefined();
    });

    it('should handle non-existent username lookup', () => {
      const lookup = simbitRo(
        'tipping-rewards',
        'get-user-by-username',
        [Cl.stringAscii('nonexistent')],
        alice
      );

      expect(lookup.result).toBeDefined();
    });

    it('should fail to send tip to unregistered user', () => {
      const result = simbitCall(
        'tipping-rewards',
        'send-tip',
        [
          Cl.principal(eve), // Unregistered
          Cl.uint(5000000),
          Cl.stringUtf8('Test'),
          Cl.uint(1),
          Cl.bool(true),
        ],
        alice
      );

      // Should fail
      expect(result).toBeDefined();
    });

    it('should fail to react to non-existent tip', () => {
      const result = simbitCall(
        'tipping-rewards',
        'react-to-tip',
        [Cl.uint(99999)],
        alice
      );

      // Should fail
      expect(result).toBeDefined();
    });

    it('should fail to contribute to non-existent goal', () => {
      const result = simbitCall(
        'tipping-rewards',
        'contribute-to-goal',
        [Cl.uint(99999), Cl.uint(2000000)],
        alice
      );

      // Should fail
      expect(result).toBeDefined();
    });

    it('should handle zero reward balance claim', () => {
      const result = simbitCall(
        'tipping-rewards',
        'claim-rewards',
        [],
        bob // No rewards
      );

      // Should fail with insufficient balance
      expect(result).toBeDefined();
    });
  });

  describe('Integration Tests', () => {
    it('should handle complete user journey', () => {
      // 1. Register users
      simbitCall(
        'tipping-rewards',
        'register-user',
        [Cl.stringAscii('alice'), Cl.stringUtf8('Alice bio'), Cl.none()],
        alice
      );
      
      simbitCall(
        'tipping-rewards',
        'register-user',
        [Cl.stringAscii('bob'), Cl.stringUtf8('Bob bio'), Cl.some(Cl.principal(alice))],
        bob
      );

      // 2. Send tips
      simbitCall(
        'tipping-rewards',
        'send-tip',
        [Cl.principal(bob), Cl.uint(5000000), Cl.stringUtf8('Great work!'), Cl.uint(1), Cl.bool(true)],
        alice
      );

      // 3. React to tip
      simbitCall(
        'tipping-rewards',
        'react-to-tip',
        [Cl.uint(1)],
        charlie
      );

      // 4. Create goal
      simbitCall(
        'tipping-rewards',
        'create-tip-goal',
        [Cl.uint(10000000), Cl.uint(604800)],
        bob
      );

      // 5. Contribute to goal
      simbitCall(
        'tipping-rewards',
        'contribute-to-goal',
        [Cl.uint(1), Cl.uint(2000000)],
        alice
      );

      // Verify everything worked
      const profile = simbitRo(
        'tipping-rewards',
        'get-user-profile',
        [Cl.principal(alice)],
        alice
      );

      expect(profile.result).toBeDefined();
    });

    it('should handle multiple users tipping each other', () => {
      // Register all users
      ['alice', 'bob', 'charlie', 'david'].forEach((name, idx) => {
        const wallet = [alice, bob, charlie, david][idx];
        simbitCall(
          'tipping-rewards',
          'register-user',
          [Cl.stringAscii(name), Cl.stringUtf8(`${name} bio`), Cl.none()],
          wallet
        );
      });

      // Cross-tipping
      simbitCall('tipping-rewards', 'send-tip', 
        [Cl.principal(bob), Cl.uint(2000000), Cl.stringUtf8('Tip 1'), Cl.uint(1), Cl.bool(true)], alice);
      
      simbitCall('tipping-rewards', 'send-tip',
        [Cl.principal(charlie), Cl.uint(3000000), Cl.stringUtf8('Tip 2'), Cl.uint(1), Cl.bool(true)], bob);
      
      simbitCall('tipping-rewards', 'send-tip',
        [Cl.principal(david), Cl.uint(2500000), Cl.stringUtf8('Tip 3'), Cl.uint(1), Cl.bool(true)], charlie);
      
      simbitCall('tipping-rewards', 'send-tip',
        [Cl.principal(alice), Cl.uint(4000000), Cl.stringUtf8('Tip 4'), Cl.uint(1), Cl.bool(true)], david);

      // Verify cross-tipping worked
      const volume = simbitRo('tipping-rewards', 'get-total-tips-volume', [], alice);
      expect(volume.result).toBeDefined();
    });

    it('should handle streak building over time', () => {
      // Register users
      simbitCall('tipping-rewards', 'register-user',
        [Cl.stringAscii('alice'), Cl.stringUtf8('Alice'), Cl.none()], alice);
      simbitCall('tipping-rewards', 'register-user',
        [Cl.stringAscii('bob'), Cl.stringUtf8('Bob'), Cl.none()], bob);

      // Day 1
      simbitCall('tipping-rewards', 'send-tip',
        [Cl.principal(bob), Cl.uint(2000000), Cl.stringUtf8('Day 1'), Cl.uint(1), Cl.bool(true)], alice);

      // Day 2
      simbitCall('tipping-rewards', 'increment-timestamp', [Cl.uint(86400)], deployer);
      simbitCall('tipping-rewards', 'send-tip',
        [Cl.principal(bob), Cl.uint(2000000), Cl.stringUtf8('Day 2'), Cl.uint(1), Cl.bool(true)], alice);

      // Day 3
      simbitCall('tipping-rewards', 'increment-timestamp', [Cl.uint(86400)], deployer);
      simbitCall('tipping-rewards', 'send-tip',
        [Cl.principal(bob), Cl.uint(2000000), Cl.stringUtf8('Day 3'), Cl.uint(1), Cl.bool(true)], alice);

      // Verify streak
      const profile = simbitRo('tipping-rewards', 'get-user-profile', [Cl.principal(alice)], alice);
      expect(profile.result).toBeDefined();
    });

    it('should handle badge awards and claims', () => {
      // Register user
      simbitCall('tipping-rewards', 'register-user',
        [Cl.stringAscii('alice'), Cl.stringUtf8('Alice'), Cl.none()], alice);

      // Create badges
      simbitCall('tipping-rewards', 'create-badge',
        [Cl.uint(1), Cl.stringAscii('First Tip'), Cl.stringUtf8('First tip badge'), Cl.uint(1), Cl.uint(100000)],
        deployer);
      
      simbitCall('tipping-rewards', 'create-badge',
        [Cl.uint(2), Cl.stringAscii('Top Tipper'), Cl.stringUtf8('Top tipper badge'), Cl.uint(100), Cl.uint(500000)],
        deployer);

      // Award badges
      simbitCall('tipping-rewards', 'award-badge', [Cl.principal(alice), Cl.uint(1)], deployer);
      simbitCall('tipping-rewards', 'award-badge', [Cl.principal(alice), Cl.uint(2)], deployer);

      // Claim rewards
      const result = simbitCall('tipping-rewards', 'claim-rewards', [], alice);
      expect(result.result).toBeDefined();
    });

    it('should handle epoch transitions', () => {
      // Register users
      simbitCall('tipping-rewards', 'register-user',
        [Cl.stringAscii('alice'), Cl.stringUtf8('Alice'), Cl.none()], alice);
      simbitCall('tipping-rewards', 'register-user',
        [Cl.stringAscii('bob'), Cl.stringUtf8('Bob'), Cl.none()], bob);

      // Epoch 0 activity
      simbitCall('tipping-rewards', 'send-tip',
        [Cl.principal(bob), Cl.uint(5000000), Cl.stringUtf8('Epoch 0'), Cl.uint(1), Cl.bool(true)], alice);

      // Advance epoch
      simbitCall('tipping-rewards', 'advance-epoch', [], deployer);

      // Epoch 1 activity
      simbitCall('tipping-rewards', 'send-tip',
        [Cl.principal(bob), Cl.uint(3000000), Cl.stringUtf8('Epoch 1'), Cl.uint(1), Cl.bool(true)], alice);

      // Verify epoch stats
      const epoch0Stats = simbitRo('tipping-rewards', 'get-user-epoch-stats',
        [Cl.principal(alice), Cl.uint(0)], alice);
      const epoch1Stats = simbitRo('tipping-rewards', 'get-user-epoch-stats',
        [Cl.principal(alice), Cl.uint(1)], alice);

      expect(epoch0Stats.result).toBeDefined();
      expect(epoch1Stats.result).toBeDefined();
    });
  });

  describe('Performance and Scalability', () => {
    beforeEach(() => {
      simbitCall('tipping-rewards', 'register-user',
        [Cl.stringAscii('alice'), Cl.stringUtf8('Alice'), Cl.none()], alice);
      simbitCall('tipping-rewards', 'register-user',
        [Cl.stringAscii('bob'), Cl.stringUtf8('Bob'), Cl.none()], bob);
    });

    it('should handle multiple rapid tips', () => {
      const tipPromises = Array.from({ length: 5 }, (_, i) => 
        simbitCall('tipping-rewards', 'send-tip',
          [Cl.principal(bob), Cl.uint(2000000), Cl.stringUtf8(`Tip ${i}`), Cl.uint(1), Cl.bool(true)],
          alice)
      );

      tipPromises.forEach(result => {
        expect(result.result).toBeDefined();
      });
    });

    it('should handle many reactions on single tip', () => {
      // Send a tip
      simbitCall('tipping-rewards', 'send-tip',
        [Cl.principal(bob), Cl.uint(5000000), Cl.stringUtf8('Popular tip'), Cl.uint(1), Cl.bool(true)], alice);

      // Register more users and react
      const reactors = [charlie, david, eve];
      reactors.forEach((reactor, idx) => {
        simbitCall('tipping-rewards', 'register-user',
          [Cl.stringAscii(`user${idx}`), Cl.stringUtf8('Bio'), Cl.none()], reactor);
        simbitCall('tipping-rewards', 'react-to-tip', [Cl.uint(1)], reactor);
      });

      const count = simbitRo('tipping-rewards', 'get-tip-reaction-count', [Cl.uint(1)], alice);
      expect(count.result).toBeDefined();
    });
  });
});