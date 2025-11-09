;; Tipping & Rewards Network Smart Contract v2
;; A comprehensive platform for sending tips, earning rewards, and building reputation

;; Constants
(define-constant contract-owner tx-sender)
(define-constant err-owner-only (err u100))
(define-constant err-not-found (err u101))
(define-constant err-insufficient-balance (err u102))
(define-constant err-invalid-amount (err u103))
(define-constant err-already-exists (err u104))
(define-constant err-unauthorized (err u105))
(define-constant err-invalid-recipient (err u106))
(define-constant err-self-tip (err u107))
(define-constant err-invalid-percentage (err u108))
(define-constant err-streak-broken (err u109))
(define-constant err-already-claimed (err u110))
(define-constant err-tier-requirement (err u111))
(define-constant err-cooldown-active (err u112))

;; Minimum amounts
(define-constant min-tip-amount u1000000) ;; 1 STX
(define-constant min-reward-claim u100000) ;; 0.1 STX

;; Platform fee (1.5%)
(define-constant platform-fee-percent u15)
(define-constant fee-divisor u1000)

;; Reward multipliers
(define-constant streak-multiplier u5) ;; 5% bonus per streak day
(define-constant referral-bonus u10) ;; 10% bonus for referrals

;; Tier thresholds
(define-constant bronze-threshold u10000000) ;; 10 STX
(define-constant silver-threshold u50000000) ;; 50 STX
(define-constant gold-threshold u100000000) ;; 100 STX
(define-constant platinum-threshold u500000000) ;; 500 STX

;; Data Variables
(define-data-var tip-counter uint u0)
(define-data-var user-counter uint u0)
(define-data-var epoch-counter uint u0)
(define-data-var timestamp-counter uint u0)
(define-data-var total-tips-volume uint u0)
(define-data-var total-rewards-distributed uint u0)
(define-data-var platform-revenue uint u0)
(define-data-var reward-pool uint u0)
(define-data-var current-epoch uint u0)

;; Data Maps

;; User profiles with enhanced features
(define-map users
    principal
    {
        username: (string-ascii 50),
        bio: (string-utf8 280),
        total-tips-sent: uint,
        total-tips-received: uint,
        tip-count-sent: uint,
        tip-count-received: uint,
        reputation-score: uint,
        tier-level: uint,
        streak-days: uint,
        last-tip-time: uint,
        referrer: (optional principal),
        referral-count: uint,
        badges: (list 10 uint),
        is-verified: bool,
        joined-at: uint
    }
)

;; Username lookup
(define-map username-lookup (string-ascii 50) principal)

;; Tips with enhanced metadata
(define-map tips
    uint ;; tip-id
    {
        sender: principal,
        recipient: principal,
        amount: uint,
        net-amount: uint,
        fee: uint,
        message: (string-utf8 280),
        tip-type: uint,
        is-public: bool,
        timestamp: uint,
        epoch: uint
    }
)

;; Tip reactions (likes/hearts)
(define-map tip-reactions
    {tip-id: uint, reactor: principal}
    bool
)

;; Tip reaction counts
(define-map tip-reaction-counts uint uint)

;; User reward balances
(define-map reward-balances principal uint)

;; Pending reward claims
(define-map pending-rewards principal uint)

;; Epoch rewards tracking
(define-map epoch-rewards
    uint ;; epoch
    {
        total-distributed: uint,
        total-tips: uint,
        participant-count: uint,
        top-tipper: (optional principal),
        top-recipient: (optional principal)
    }
)

;; User epoch stats
(define-map user-epoch-stats
    {user: principal, epoch: uint}
    {
        tips-sent: uint,
        tips-received: uint,
        volume-sent: uint,
        volume-received: uint
    }
)

;; Leaderboard entries
(define-map leaderboard
    {category: uint, rank: uint}
    {
        user: principal,
        amount: uint,
        epoch: uint
    }
)

;; Badges
(define-map badges
    uint ;; badge-id
    {
        name: (string-ascii 50),
        description: (string-utf8 200),
        requirement: uint,
        reward-amount: uint
    }
)

;; User badge claims
(define-map user-badge-claims
    {user: principal, badge-id: uint}
    bool
)

;; Referral tracking
(define-map referral-rewards principal uint)

;; Tip goals/challenges
(define-map tip-goals
    uint ;; goal-id
    {
        creator: principal,
        target-amount: uint,
        current-amount: uint,
        deadline: uint,
        is-active: bool,
        contributors: (list 20 principal)
    }
)

(define-data-var goal-counter uint u0)

;; Cooldown tracking for spam prevention
(define-map user-cooldowns
    {user: principal, action: uint}
    uint
)

;; Read-only functions

(define-read-only (get-user-profile (user principal))
    (ok (map-get? users user))
)

(define-read-only (get-user-by-username (username (string-ascii 50)))
    (ok (map-get? username-lookup username))
)

(define-read-only (get-tip (tip-id uint))
    (ok (map-get? tips tip-id))
)

(define-read-only (get-tip-reaction-count (tip-id uint))
    (ok (default-to u0 (map-get? tip-reaction-counts tip-id)))
)

(define-read-only (has-reacted (tip-id uint) (user principal))
    (ok (default-to false (map-get? tip-reactions {tip-id: tip-id, reactor: user})))
)

(define-read-only (get-reward-balance (user principal))
    (ok (default-to u0 (map-get? reward-balances user)))
)

(define-read-only (get-pending-rewards (user principal))
    (ok (default-to u0 (map-get? pending-rewards user)))
)

(define-read-only (get-total-tips-volume)
    (ok (var-get total-tips-volume))
)

(define-read-only (get-reward-pool)
    (ok (var-get reward-pool))
)

(define-read-only (get-current-epoch)
    (ok (var-get current-epoch))
)

(define-read-only (get-current-timestamp)
    (ok (var-get timestamp-counter))
)

(define-read-only (get-epoch-rewards (epoch uint))
    (ok (map-get? epoch-rewards epoch))
)

(define-read-only (get-user-epoch-stats (user principal) (epoch uint))
    (ok (map-get? user-epoch-stats {user: user, epoch: epoch}))
)

(define-read-only (get-leaderboard-entry (category uint) (rank uint))
    (ok (map-get? leaderboard {category: category, rank: rank}))
)

(define-read-only (get-badge (badge-id uint))
    (ok (map-get? badges badge-id))
)

(define-read-only (has-badge (user principal) (badge-id uint))
    (ok (default-to false (map-get? user-badge-claims {user: user, badge-id: badge-id})))
)

(define-read-only (get-referral-rewards (user principal))
    (ok (default-to u0 (map-get? referral-rewards user)))
)

(define-read-only (get-tip-goal (goal-id uint))
    (ok (map-get? tip-goals goal-id))
)

(define-read-only (calculate-tier (total-volume uint))
    (ok 
        (if (>= total-volume platinum-threshold)
            u4
            (if (>= total-volume gold-threshold)
                u3
                (if (>= total-volume silver-threshold)
                    u2
                    (if (>= total-volume bronze-threshold)
                        u1
                        u0
                    )
                )
            )
        )
    )
)

;; Public functions

;; Register a new user
(define-public (register-user (username (string-ascii 50)) (bio (string-utf8 280)) (referrer (optional principal)))
    (let
        (
            (caller tx-sender)
            (current-time (var-get timestamp-counter))
        )
        ;; Check if user already exists
        (asserts! (is-none (map-get? users caller)) err-already-exists)
        
        ;; Check if username is available
        (asserts! (is-none (map-get? username-lookup username)) err-already-exists)
        
        ;; Validate referrer if provided
        (match referrer
            ref-user 
                (begin
                    (asserts! (is-some (map-get? users ref-user)) err-not-found)
                    (let
                        (
                            (ref-profile (unwrap! (map-get? users ref-user) err-not-found))
                        )
                        ;; Update referrer stats
                        (map-set users ref-user
                            (merge ref-profile {
                                referral-count: (+ (get referral-count ref-profile) u1)
                            })
                        )
                    )
                )
            true
        )
        
        ;; Create user profile
        (map-set users caller {
            username: username,
            bio: bio,
            total-tips-sent: u0,
            total-tips-received: u0,
            tip-count-sent: u0,
            tip-count-received: u0,
            reputation-score: u100,
            tier-level: u0,
            streak-days: u0,
            last-tip-time: u0,
            referrer: referrer,
            referral-count: u0,
            badges: (list),
            is-verified: false,
            joined-at: current-time
        })
        
        ;; Map username
        (map-set username-lookup username caller)
        
        ;; Update counter
        (var-set user-counter (+ (var-get user-counter) u1))
        
        (ok true)
    )
)

;; Update user profile
(define-public (update-profile (bio (string-utf8 280)))
    (let
        (
            (caller tx-sender)
            (user-profile (unwrap! (map-get? users caller) err-not-found))
        )
        (map-set users caller
            (merge user-profile {bio: bio})
        )
        (ok true)
    )
)

;; Send a tip with enhanced features
(define-public (send-tip 
    (recipient principal) 
    (amount uint) 
    (message (string-utf8 280))
    (tip-type uint)
    (is-public bool))
    (let
        (
            (caller tx-sender)
            (platform-fee (/ (* amount platform-fee-percent) fee-divisor))
            (net-amount (- amount platform-fee))
            (tip-id (+ (var-get tip-counter) u1))
            (sender-profile (unwrap! (map-get? users caller) err-not-found))
            (recipient-profile (unwrap! (map-get? users recipient) err-not-found))
            (current-time (var-get timestamp-counter))
            (current-epoch-num (var-get current-epoch))
            (last-tip (get last-tip-time sender-profile))
        )
        ;; Validation checks
        (asserts! (>= amount min-tip-amount) err-invalid-amount)
        (asserts! (not (is-eq caller recipient)) err-self-tip)
        
        ;; Transfer net amount to recipient
        (try! (stx-transfer? net-amount caller recipient))
        
        ;; Transfer platform fee to contract
        (try! (stx-transfer? platform-fee caller (as-contract tx-sender)))
        
        ;; Update platform revenue and reward pool
        (let
            (
                (pool-allocation (/ (* platform-fee u60) u100))
            )
            (var-set platform-revenue (+ (var-get platform-revenue) (- platform-fee pool-allocation)))
            (var-set reward-pool (+ (var-get reward-pool) pool-allocation))
        )
        
        ;; Calculate streak
        (let
            (
                (time-diff (- current-time last-tip))
                (new-streak 
                    (if (and (> last-tip u0) (<= time-diff u86400))
                        (+ (get streak-days sender-profile) u1)
                        u1
                    )
                )
                (streak-bonus (/ (* net-amount (* new-streak streak-multiplier)) u100))
            )
            
            ;; Store tip details
            (map-set tips tip-id {
                sender: caller,
                recipient: recipient,
                amount: amount,
                net-amount: net-amount,
                fee: platform-fee,
                message: message,
                tip-type: tip-type,
                is-public: is-public,
                timestamp: current-time,
                epoch: current-epoch-num
            })
            
            ;; Calculate new tier for sender
            (let
                (
                    (new-sender-total (+ (get total-tips-sent sender-profile) amount))
                    (new-sender-tier (unwrap-panic (calculate-tier new-sender-total)))
                )
                
                ;; Update sender profile
                (map-set users caller
                    (merge sender-profile {
                        total-tips-sent: new-sender-total,
                        tip-count-sent: (+ (get tip-count-sent sender-profile) u1),
                        reputation-score: (+ (get reputation-score sender-profile) u2),
                        tier-level: new-sender-tier,
                        streak-days: new-streak,
                        last-tip-time: current-time
                    })
                )
            )
            
            ;; Calculate new tier for recipient
            (let
                (
                    (new-recipient-total (+ (get total-tips-received recipient-profile) net-amount))
                    (new-recipient-tier (unwrap-panic (calculate-tier new-recipient-total)))
                )
                
                ;; Update recipient profile
                (map-set users recipient
                    (merge recipient-profile {
                        total-tips-received: new-recipient-total,
                        tip-count-received: (+ (get tip-count-received recipient-profile) u1),
                        reputation-score: (+ (get reputation-score recipient-profile) u3),
                        tier-level: new-recipient-tier
                    })
                )
            )
            
            ;; Add pending rewards (streak bonus)
            (if (> streak-bonus u0)
                (map-set pending-rewards caller 
                    (+ (default-to u0 (map-get? pending-rewards caller)) streak-bonus))
                true
            )
            
            ;; Handle referral bonus
            (match (get referrer sender-profile)
                referrer-addr
                    (let
                        (
                            (referral-amount (/ (* net-amount referral-bonus) u100))
                        )
                        (map-set referral-rewards referrer-addr
                            (+ (default-to u0 (map-get? referral-rewards referrer-addr)) referral-amount))
                    )
                true
            )
            
            ;; Update epoch stats
            (let
                (
                    (sender-epoch-stats (default-to 
                        {tips-sent: u0, tips-received: u0, volume-sent: u0, volume-received: u0}
                        (map-get? user-epoch-stats {user: caller, epoch: current-epoch-num})
                    ))
                    (recipient-epoch-stats (default-to
                        {tips-sent: u0, tips-received: u0, volume-sent: u0, volume-received: u0}
                        (map-get? user-epoch-stats {user: recipient, epoch: current-epoch-num})
                    ))
                )
                (map-set user-epoch-stats {user: caller, epoch: current-epoch-num}
                    (merge sender-epoch-stats {
                        tips-sent: (+ (get tips-sent sender-epoch-stats) u1),
                        volume-sent: (+ (get volume-sent sender-epoch-stats) amount)
                    })
                )
                (map-set user-epoch-stats {user: recipient, epoch: current-epoch-num}
                    (merge recipient-epoch-stats {
                        tips-received: (+ (get tips-received recipient-epoch-stats) u1),
                        volume-received: (+ (get volume-received recipient-epoch-stats) net-amount)
                    })
                )
            )
            
            ;; Update global counters
            (var-set tip-counter tip-id)
            (var-set total-tips-volume (+ (var-get total-tips-volume) amount))
            
            (ok tip-id)
        )
    )
)

;; React to a tip
(define-public (react-to-tip (tip-id uint))
    (let
        (
            (caller tx-sender)
            (tip-info (unwrap! (map-get? tips tip-id) err-not-found))
        )
        ;; Check if already reacted
        (asserts! (not (default-to false (map-get? tip-reactions {tip-id: tip-id, reactor: caller}))) err-already-claimed)
        
        ;; Add reaction
        (map-set tip-reactions {tip-id: tip-id, reactor: caller} true)
        
        ;; Update count
        (map-set tip-reaction-counts tip-id
            (+ (default-to u0 (map-get? tip-reaction-counts tip-id)) u1)
        )
        
        (ok true)
    )
)

;; Claim accumulated rewards
(define-public (claim-rewards)
    (let
        (
            (caller tx-sender)
            (pending-amount (default-to u0 (map-get? pending-rewards caller)))
            (referral-amount (default-to u0 (map-get? referral-rewards caller)))
            (total-claim (+ pending-amount referral-amount))
        )
        ;; Check if there are rewards to claim
        (asserts! (> total-claim min-reward-claim) err-insufficient-balance)
        
        ;; Check reward pool has enough
        (asserts! (<= total-claim (var-get reward-pool)) err-insufficient-balance)
        
        ;; Transfer rewards
        (try! (as-contract (stx-transfer? total-claim tx-sender caller)))
        
        ;; Update balances
        (map-set reward-balances caller 
            (+ (default-to u0 (map-get? reward-balances caller)) total-claim))
        
        ;; Reset pending rewards
        (map-delete pending-rewards caller)
        (map-delete referral-rewards caller)
        
        ;; Update pool and distributed amount
        (var-set reward-pool (- (var-get reward-pool) total-claim))
        (var-set total-rewards-distributed (+ (var-get total-rewards-distributed) total-claim))
        
        (ok total-claim)
    )
)

;; Create a tip goal/challenge
(define-public (create-tip-goal (target-amount uint) (deadline-offset uint))
    (let
        (
            (caller tx-sender)
            (goal-id (+ (var-get goal-counter) u1))
            (current-time (var-get timestamp-counter))
            (deadline (+ current-time deadline-offset))
        )
        (asserts! (is-some (map-get? users caller)) err-not-found)
        (asserts! (> target-amount u0) err-invalid-amount)
        
        (map-set tip-goals goal-id {
            creator: caller,
            target-amount: target-amount,
            current-amount: u0,
            deadline: deadline,
            is-active: true,
            contributors: (list)
        })
        
        (var-set goal-counter goal-id)
        
        (ok goal-id)
    )
)

;; Contribute to a tip goal
(define-public (contribute-to-goal (goal-id uint) (amount uint))
    (let
        (
            (caller tx-sender)
            (goal-info (unwrap! (map-get? tip-goals goal-id) err-not-found))
            (current-time (var-get timestamp-counter))
        )
        (asserts! (get is-active goal-info) err-invalid-amount)
        (asserts! (<= current-time (get deadline goal-info)) err-invalid-amount)
        (asserts! (>= amount min-tip-amount) err-invalid-amount)
        
        ;; Process as regular tip to goal creator
        (try! (send-tip (get creator goal-info) amount u"Goal contribution" u1 true))
        
        ;; Update goal
        (map-set tip-goals goal-id
            (merge goal-info {
                current-amount: (+ (get current-amount goal-info) amount)
            })
        )
        
        (ok true)
    )
)

;; Award a badge to user
(define-public (award-badge (user principal) (badge-id uint))
    (let
        (
            (user-profile (unwrap! (map-get? users user) err-not-found))
            (badge-info (unwrap! (map-get? badges badge-id) err-not-found))
        )
        (asserts! (is-eq tx-sender contract-owner) err-owner-only)
        
        ;; Check if already claimed
        (asserts! (not (default-to false (map-get? user-badge-claims {user: user, badge-id: badge-id}))) err-already-claimed)
        
        ;; Mark as claimed
        (map-set user-badge-claims {user: user, badge-id: badge-id} true)
        
        ;; Add reward to pending
        (map-set pending-rewards user
            (+ (default-to u0 (map-get? pending-rewards user)) (get reward-amount badge-info))
        )
        
        (ok true)
    )
)

;; Create a badge (admin)
(define-public (create-badge 
    (badge-id uint)
    (name (string-ascii 50))
    (description (string-utf8 200))
    (requirement uint)
    (reward-amount uint))
    (begin
        (asserts! (is-eq tx-sender contract-owner) err-owner-only)
        
        (map-set badges badge-id {
            name: name,
            description: description,
            requirement: requirement,
            reward-amount: reward-amount
        })
        
        (ok true)
    )
)

;; Update leaderboard (admin or automated)
(define-public (update-leaderboard (category uint) (rank uint) (user principal) (amount uint))
    (begin
        (asserts! (is-eq tx-sender contract-owner) err-owner-only)
        
        (map-set leaderboard {category: category, rank: rank} {
            user: user,
            amount: amount,
            epoch: (var-get current-epoch)
        })
        
        (ok true)
    )
)

;; Verify user (admin)
(define-public (verify-user (user principal))
    (let
        (
            (user-profile (unwrap! (map-get? users user) err-not-found))
        )
        (asserts! (is-eq tx-sender contract-owner) err-owner-only)
        
        (map-set users user
            (merge user-profile {is-verified: true})
        )
        
        (ok true)
    )
)

;; Advance epoch
(define-public (advance-epoch)
    (let
        (
            (current-epoch-num (var-get current-epoch))
        )
        (asserts! (is-eq tx-sender contract-owner) err-owner-only)
        
        (var-set current-epoch (+ current-epoch-num u1))
        (var-set epoch-counter (+ (var-get epoch-counter) u1))
        
        (ok (var-get current-epoch))
    )
)

;; Increment timestamp (simulates time)
(define-public (increment-timestamp (amount uint))
    (begin
        (var-set timestamp-counter (+ (var-get timestamp-counter) amount))
        (ok (var-get timestamp-counter))
    )
)

;; Withdraw platform revenue (admin)
(define-public (withdraw-platform-revenue (amount uint))
    (begin
        (asserts! (is-eq tx-sender contract-owner) err-owner-only)
        (asserts! (<= amount (var-get platform-revenue)) err-insufficient-balance)
        
        (try! (as-contract (stx-transfer? amount tx-sender contract-owner)))
        
        (var-set platform-revenue (- (var-get platform-revenue) amount))
        
        (ok true)
    )
)