---
title: "Microduck Fight Club: Act 1"
description: "Two simulated Microduck robots, first to fall loses, and what they did instead of fighting."
kind: note
draft: true
topics: ["Robotics", "Reinforcement learning", "Simulation"]
published: 2026-11-26
image:
  src: /images/notes/microduck-fight-club/microduck_fight_club_wide.png
  alt: "Two Microduck robots in front of a green brick wall. The front one holds a pink bar of soap stamped Fight Club in its beak."
---

I am breaking the first rule of Microduck Fight Club. Let's talk about Microduck Fight Club.

I was captivated by the [Pollen Robotics Microduck](https://pollen-robotics.com/microduck/) robot from the moment I first saw it.
Microduck is a small bipedal robot, about 800 g and 25 cm tall, with 14 servos.

<figure>
  <img src="https://pollen-robotics.com/assets/microduck/squad.webp" alt="Four Pollen Robotics Microducks in four different colors."/>
  <figcaption>The <a href="https://pollen-robotics.com/microduck/" target="_blank" >Pollen Robotics Microduck</a> in it's four color-ways.</figcaption>
</figure>

I never committed to buying one, at least not yet, but I learned that the software side of Microduck is very open. ([Microduck RL repo on Github](https://github.com/pollen-robotics/microduck_rl))


I wanted to get back into Reinforcement Learning (RL) and was thinking about cool projects for Microduck.
I first wanted to teach it to do a forward roll, since I do Parkour myself, but that already existed!
So I started teaching it a 360 degree upright spin policy. My thinking was to use it as an emote or cool trick.
I got quite far, but then I had another idea: train it to fight in simulation, kind of like Neo in The Matrix.
And I could do that: 1 vs. 1 in simulation, and reward the winning duck.

I trained the policies in mjlab, a GPU simulator built on MuJoCo Warp, using [Proximal Policy Optimization (PPO)](https://en.wikipedia.org/wiki/Proximal_policy_optimization).
I built and ran all of this with Claude as my coding agent.

Mind you, everything here is simulation. Nothing ran on a real robot.

## The idea

Two identical ducks in one arena. The first one to fall loses.

The reward is only given at the end: +1 for the winner, minus 1 for the loser, 0 for a draw.
No reward for attacking, for getting close, for anything in between.
I wanted the behaviour to come out of self-play, with the learner playing against frozen earlier versions of itself.

Both ducks start from the existing pre-trained walking policy, so they can already stand and walk.

## Aaaaaand fight! ... And they just stood there

In the first pilot, 99.9% of 3,072 training games ended at the 12 second time limit.
The ducks stood where they spawned, 0.65 m apart.

The reason is simple, really. A draw pays 0, and an even fight also pays 0 on average. Engaging only adds risk.

So I changed the game, not the reward: a ring that shrinks from 1 m to nothing over the 12 seconds, and leaving it loses.

That kinda worked. After 1,807 updates the ducks touched in 78% of games, and later snapshots beat earlier ones.
But 75% of games ended by ring-out, usually decided by a few centimetres, and only 12% ended with a fall after contact.
It was a shoving clinch for the middle, not a fight.

## What counts as falling?

Close-up clips showed ducks lying on the floor while the game carried on.
In 25% of games a duck was tilted more than 60 degrees for at least half a second without being ruled fallen.
They land on their thighs, so the "torso touches the floor" test missed them.

For me a duck sitting on the floor has fallen. So the new rule is: anything other than a foot on the floor for 0.12 seconds is a fall.

Together with that I made the ring stop shrinking at 0.30 m, so both ducks fit and position alone does not win, and I made the time limit cost as much as a loss.
I will call these the brawl rules.

With the unchanged fighter, 41% of games now ended in a fall after contact.

<figure>
  <video controls playsinline preload="metadata" poster="/images/notes/microduck-fight-club/first_brawl_clip.png" aria-label="Two simulated Microducks pushing each other under the brawl rules">
    <source src="/videos/microduck-fight-club/first_brawl_clip.mp4" type="video/mp4" />
  </video>
  <figcaption>One of the first clips under the brawl rules.</figcaption>
</figure>

I loved these clips. They almost look like a brawl.

I also liked that the ducks hold their head to the side, and my guess was that this keeps the opponent from hitting it and knocking them back.
I measured it: it is a fixed stance (head yaw about 18 to 20 degrees) that they hold even when the opponent is more than half a metre away.
Whether it protects them is untested.

## Training made them worse

Then I trained under the brawl rules for almost two hours. Every later snapshot lost to the fighter the run started from.
The last one managed 21 wins, 67 losses and 40 draws against it, and falls without any contact went from 2% to 14% of games.

My first diagnosis was wrong.
The learning rate was stuck at the lowest value the library allows, so I made that limit ten times lower and ran again.
The learning rate dropped all the way, and the policy still changed too much per update. Then it froze.

The real cause was hiding in an average.
PPO learns how much random noise to add to each joint. The mean over all joints looked fine at about 0.05 rad.
But the right knee had gone from 0.1 to 0.006, and later to 0.0002.

![Right knee action noise over training](/images/notes/microduck-fight-club/chart_knee_noise.png)

The measure of "how much did the policy change" divides by that noise. One joint with almost none makes every ordinary update look enormous, so the schedule keeps shrinking the step until learning stops.

![Policy change per update for the three runs](/images/notes/microduck-fight-club/chart_policy_change.png)

The fix is a lower bound of 0.03 rad on every joint's noise.
Before training with it I checked that the extra noise does not cost balance: the fighter fell before any contact in 2.5% of games with and without it.

And it did fix the learning. The policy change per update went back to 0.007 to 0.009.

## Decisive, and still worse

With the noise floor I ran two 55 minute runs from the same starting fighter.

Run A used the brawl rules as they were.
Run B tried something else: pay a little for contact (0.3 over a whole game) and get rid of the shrinking circle.
(I kept a fixed edge at 1 m, so the same fighter could be continued.)

| Fighter against itself, 512 games | Time limit | Falls | Ring-outs |
|---|---|---|---|
| starting fighter, brawl rules | 47% | 44% | 9% |
| run A, brawl rules | 29% | 56% | 15% |
| starting fighter, fixed edge | 87% | 13% | 0% |
| run B, fixed edge | 47% | 53% | 0% |

So the ring is not needed. Without it, decided games went from 13% to 53%.
And about two thirds of the falls follow a push harder than the duck's own weight, which is about 8 N.

<figure>
  <video controls playsinline preload="metadata" poster="/images/notes/microduck-fight-club/grid_start_vs_start.png" aria-label="Nine fights of the starting fighter against itself">
    <source src="/videos/microduck-fight-club/grid_start_vs_start.mp4" type="video/mp4" />
  </video>
  <figcaption>Before: the starting fighter against itself under the brawl rules. Five of nine fights end at the time limit.</figcaption>
</figure>

<figure>
  <video controls playsinline preload="metadata" poster="/images/notes/microduck-fight-club/grid_run_b_vs_itself.png" aria-label="Nine fights of the run B fighter against itself">
    <source src="/videos/microduck-fight-club/grid_run_b_vs_itself.mp4" type="video/mp4" />
  </video>
  <figcaption>After: run B against itself, no shrinking ring.</figcaption>
</figure>

But both new fighters lost to the old one. Run A went 32 wins, 56 losses, 40 draws, and the new fighter was the one falling about twice as often.

<figure>
  <video controls playsinline preload="metadata" poster="/images/notes/microduck-fight-club/grid_run_a_vs_start.png" aria-label="Nine fights of the run A fighter against the starting fighter">
    <source src="/videos/microduck-fight-club/grid_run_a_vs_start.mp4" type="video/mp4" />
  </video>
  <figcaption>Run A (blue ball) against the starting fighter (orange ball).</figcaption>
</figure>

This time the cause was in one of my own rules.
If the time limit costs as much as a loss, a risky attack costs nothing. You were going to lose that game anyway.
Counted the way training pays, run A's fighter scores minus 0.53 against the old one, and the old one scores minus 0.47 against itself. Basically the same.

Training did what the rules paid for. It produced ducks that gamble.

![How games ended during runs A, B and 1](/images/notes/microduck-fight-club/chart_outcomes.png)

## Half a loss

Run 1 changed two things: the time limit costs half a loss, and the starting fighter stays in the opponent pool for good, in a quarter of the games.

That stopped the regression. Over 512 games the new fighter and the old one each won 16%.
It decided 32% of its own games, where the old one decides 13%, and it beat run B's reckless fighter 36% to 12%.

<figure>
  <video controls playsinline preload="metadata" poster="/images/notes/microduck-fight-club/grid_run_1_vs_start.png" aria-label="Nine fights of the run 1 fighter against the starting fighter">
    <source src="/videos/microduck-fight-club/grid_run_1_vs_start.mp4" type="video/mp4" />
  </video>
  <figcaption>Run 1 (blue) against the starting fighter (orange).</figcaption>
</figure>

I let it run for another 55 minutes. It became more decisive, 69% of its own games, and sloppier again: falls with no contact in the last second went from 6% to 14%.

So the milder time limit slows the drift towards gambling. It does not stop it.

## They are not even looking

While watching the clips I noticed ducks pushing backwards against the opponent. That is unrealistic. A duck cannot see behind itself.

It was real, and it got worse with training: the opponent was behind the duck in 6% of touching time for the starting fighter and 35% for run B.
(That is from nine clips per fighter, so rough.)

Until then every duck knew the opponent's exact position, orientation and speed in all directions.
My idea was to only give that information while the opponent is in the camera's view, and to also give its rough location in the frame, so the duck can learn to connect its head joints with what it sees.

Of course this is still not realistic. On the real robot I would need monocular SLAM or something similar to get those estimates. But it would prevent the omniscient ducks.

The camera on the prototype is a Raspberry Pi Camera v2 (an IMX219 sensor), according to the bring-up notes in the public Microduck repo.
Its field of view is not published anywhere I could find, so I assume the stock lens: 62 by 49 degrees.

Then I measured how often today's fighters would see the opponent through that camera.

![Share of steps with the opponent in view, by field of view](/images/notes/microduck-fight-club/chart_in_view.png)

22% of the time for the starting fighter. 10% for run B's fighter, and 3% while touching.

I was mostly scared that I could not bolt this rule on, and would have to start again from walking.
So I switched it on for the existing fighter without any retraining.
It kept its balance and still met the opponent in 98% of games, while seeing it in 16% of steps.

Good news for bolting on. But how does a blind duck find its opponent?

It does not find it. Both ducks walk to the centre of the ring, and the other one happens to be there.

![Games with contact when inputs are removed](/images/notes/microduck-fight-club/chart_navigate.png)

Blind to the opponent, run 1's fighter even decided more of its games (43%) than with sight (37%).

Three things made this work: the ducks are told where the ring centre is, they spawn mirrored around it, and they spawn facing each other.

And that is what I am going to fix next.

So far, no strikes or dodges have shown up. In the fights I went through frame by frame, the ducks walk into each other and lean until one tips.

P.S. After writing this, I found out that [Duck Fight Club](https://duckfight.club/) already exists ([on Product Hunt](https://www.producthunt.com/products/duckfightclub)). You submit your policy, and it fights for the win in simulation. It is not affiliated with this project in any way.
