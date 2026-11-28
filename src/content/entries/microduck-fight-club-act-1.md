---
title: "Microduck Fight Club: Act 1"
description: "Two simulated Microduck robots, first to fall loses, and what they did instead of fighting."
kind: note
draft: false
featured: 1
topics: ["Robotics", "Reinforcement learning", "Simulation"]
published: 2026-11-26
image:
  src: /images/notes/microduck-fight-club/microduck_fight_club_wide.webp
  alt: "Two Microduck robots in front of a green brick wall. The front one holds a pink bar of soap stamped Fight Club in its beak."
---

I am breaking the first rule of Microduck Fight Club. Let's talk about Microduck Fight Club.

I was captivated by the [Pollen Robotics Microduck](https://pollen-robotics.com/microduck/) robot from the moment I first saw it.
Microduck is a small bipedal robot, about 800 g and 25 cm tall, with 14 servos.

<figure>
  <img src="/images/notes/microduck-fight-club/microduck-kickabout.webp" alt="Three Microduck robots, blue, white and grey, on a green mesh floor next to a small ball. A hand holds the white one by its head." width="1600" height="902" loading="lazy" />
  <figcaption>Three Microducks and a ball. Photo from the <a href="https://pollen-robotics.com/microduck/press-kit/">Pollen Robotics press kit</a>.</figcaption>
</figure>

I never committed to buying one, at least not yet, but I learned that the software side of Microduck is very open. ([Microduck RL repo on GitHub](https://github.com/pollen-robotics/microduck_rl))


I wanted to get back into Reinforcement Learning (RL) and was thinking about cool projects for Microduck.
I first wanted to teach it to do a forward roll, since I do Parkour myself, but that already existed!
So I started teaching it a 360-degree upright spin policy. My thinking was to use it as an emote or cool trick.
I got quite far, but then I had another idea: train it to fight in simulation, kind of like Neo in The Matrix.
And I could do that: 1 vs. 1 in simulation, and reward the winning duck.

I trained the policies in mjlab, a GPU simulator built on MuJoCo Warp, using [Proximal Policy Optimization (PPO)](https://en.wikipedia.org/wiki/Proximal_policy_optimization).
Naturally, I used a coding agent for most of the setup and to watch over the training and then generate plots upon finishing. I was mainly using Claude Opus 5.5 on High. Interestingly enough, all the GPT-6.2 models (6.2-Astra and 6.2-Sol) outright refused to work on this, as it theoretically could be deployed on a real Microduck. Their boundary was that the two agents could not interact with each other, while it allowed for them to compete. It suggested a duck race.

But just for the record: This project is for research purposes only for Multi-Agent Reinforcement Learning (MARL), specifically competitive MARL.

Everything here was only in simulation. Nothing ran on a real robot.

## The idea

Two identical ducks in one arena. The first one to fall loses.

The reward is only given at the end: +1 for the winner, minus 1 for the loser, 0 for a draw.
No reward for attacking, for getting close, or for anything in between.
I wanted the behavior to come out of self-play, with the learner playing against frozen earlier versions of itself.

Both ducks start from the existing pre-trained walking policy, so they can already stand and walk.

I also wanted to make sure that the duck does not get all the information of all the joints from the opponent. This makes it simpler for now, as it only gets the opponent's relative position, orientation and velocity, not its joints.

## Aaaaaand fight! ... And they just stood there

In the first pilot, 99.9% of 3,072 training games ended at the 12-second time limit.
The ducks stood where they spawned, 0.65 m apart.

And honestly, what did I expect. A draw pays 0, and an even fight also pays 0 on average. Engaging only adds risk.

So I changed the game, not the reward: the area got an outer ring that shrinks from 1 m to nothing over the 12 seconds, and leaving it loses.

That kinda worked. After 1,807 updates the ducks touched in 78% of games, and later snapshots beat earlier ones.
But 75% of games ended by ring-out, usually decided by a few centimeters, and only 12% ended with a fall after contact.
It was a shoving clinch for the middle, not a fight.

## What counts as falling?

Close-up clips showed ducks lying on the floor while the game carried on.
In 25% of games a duck was tilted more than 60 degrees for at least half a second without being ruled fallen.
They land on their thighs, so the "torso touches the floor" test missed them.

For me a duck sitting on the floor has fallen. So the new rule is: anything other than a foot on the floor for 0.12 seconds is a fall.

Together with that I made the ring stop shrinking at 0.30 m, so both ducks fit and position alone does not win, and I made the time limit cost as much as a loss.
I will call these the brawl rules.

I took the fighter from the shrinking-ring training and only changed the rules: 41% of games now ended in a fall after contact.
I will call it the starting fighter. Every later run starts from it.

<figure>
  <video controls playsinline preload="metadata" poster="/images/notes/microduck-fight-club/first_brawl_clip.png" aria-label="Two simulated Microducks pushing each other under the brawl rules">
    <source src="/videos/microduck-fight-club/first_brawl_clip.mp4" type="video/mp4" />
  </video>
  <figcaption>One of the first clips under the brawl rules.</figcaption>
</figure>

I loved these clips. They almost look like a brawl.

I also liked that the ducks hold their head to the side, and my guess was that this keeps the opponent from hitting it and knocking them back.
I measured it: it is a fixed stance (head yaw about 18 to 20 degrees) that they hold even when the opponent is more than half a meter away.
Whether it protects them is untested.

## Training made them worse

Then I trained the starting fighter under the brawl rules for almost two hours. Every later snapshot lost to the starting fighter, and falls without any contact went from 2% to 14% of games.

My first guess was the learning rate, which was stuck at the lowest value the library allows. Lowering that limit did not help.
The real cause was hiding in an average.
PPO learns how much random noise to add to each joint. The mean over all joints looked fine at about 0.05 rad, but the right knee had dropped from 0.1 to 0.0002.

The measure of "how much did the policy change" divides by that noise. One joint with almost none makes every ordinary update look enormous, so the learning rate schedule keeps shrinking the step until learning stops.

![Policy change per update with no floor, a lower learning-rate floor, and the noise floor](/images/notes/microduck-fight-club/chart_policy_change.png)

A lower bound of 0.03 rad on every joint's noise fixed it. And it did not cost balance: the fighter fell before any contact in 2.5% of games with and without it.

## Ducks that gamble

With the noise floor I ran two ~1 hour runs from the starting fighter, and named them after their rules.

The full-loss run kept the brawl rules as they were, so the time limit still costs as much as a loss.
The contact run tried something else: pay a little for contact (0.3 over a whole game) and get rid of the shrinking circle.
(I kept a fixed edge at 1 m, so the same fighter could be continued.)

I call the fighters they produced the full-loss fighter and the contact fighter.

| Fighter against itself, 512 games | Time limit | Falls | Ring-outs |
|---|---|---|---|
| starting fighter, brawl rules | 47% | 44% | 9% |
| full-loss fighter, brawl rules | 29% | 56% | 15% |
| starting fighter, fixed edge | 87% | 13% | 0% |
| contact fighter, fixed edge | 47% | 53% | 0% |

So the ring is not needed anymore. Without it, decided games went from 13% to 53%.
And about two thirds of the falls follow a push harder than the duck's own weight, which is about 8 N.

<figure>
  <video controls playsinline preload="metadata" poster="/images/notes/microduck-fight-club/grid_start_vs_start.png" aria-label="Nine fights of the starting fighter against itself">
    <source src="/videos/microduck-fight-club/grid_start_vs_start.mp4" type="video/mp4" />
  </video>
  <figcaption>Before: the starting fighter against itself under the brawl rules. Five of nine fights end at the time limit.</figcaption>
</figure>

<figure>
  <video controls playsinline preload="metadata" poster="/images/notes/microduck-fight-club/grid_run_b_vs_itself.png" aria-label="Nine fights of the contact fighter against itself">
    <source src="/videos/microduck-fight-club/grid_run_b_vs_itself.mp4" type="video/mp4" />
  </video>
  <figcaption>After: the contact fighter against itself, no shrinking ring.</figcaption>
</figure>

But both new fighters lost to the starting fighter. The full-loss fighter went 32 wins, 56 losses and 40 draws against it, and it was the one falling about twice as often.

This time the cause was in one of my own rules.
If the time limit costs as much as a loss, a risky attack costs nothing. You were going to lose that game anyway.
Training did what the rules said. It produced ducks that gamble.

So I started a third run, the half-loss run. The time limit costs only half a loss, and the starting fighter stays in the opponent pool for good, in a quarter of the games.
That stopped the regression. Over 512 games the half-loss fighter and the starting fighter each won 16%, and the half-loss fighter beat the reckless contact fighter 36% to 12%.

![How games ended during the full-loss, contact and half-loss runs](/images/notes/microduck-fight-club/chart_outcomes.png)

I let the half-loss run go for another 55 minutes. It became more decisive, deciding 69% of its own games, and sloppier again: falls with no contact in the last second went from 6% to 14%.
So the milder time limit slows the drift towards gambling. It does not stop it.

## They are not even looking

While watching the clips I noticed ducks pushing backwards against the opponent. That is unrealistic. A duck cannot see behind itself.

This was a real thing, and it got worse with training: the opponent was behind the duck in 6% of touching time for the starting fighter and 35% for the contact fighter.
(That is from nine clips per fighter, so rough.)

Until then every duck knew the opponent's exact position, orientation and speed in all directions.
My idea was to only give that information while the opponent is in the camera's view, and to also give its rough location in the frame, so the duck can learn to connect its head joints with what it sees.

Of course this is still not realistic. On the real robot I would need monocular SLAM or something similar to get those estimates. But it would prevent the omniscient ducks.

The camera on the prototype is a Raspberry Pi Camera v2 (an IMX219 sensor), according to the bring-up notes in the public Microduck repo.
Its field of view is not published anywhere I could find, so I assume the stock lens: 62 by 49 degrees.

Then I measured how often the starting fighter and the contact fighter would see the opponent through that camera.

![Share of steps with the opponent in view, by field of view](/images/notes/microduck-fight-club/chart_in_view.png)

22% of the time for the starting fighter. 10% for the contact fighter, and 3% while touching.

I was mostly scared that I could not bolt this rule on, and would have to start again from walking.
So I switched it on for the starting fighter without any retraining.
It kept its balance and still met the opponent in 98% of games, while seeing it in 16% of steps.

Good news for bolting on. But how does a blind duck find its opponent?

It does not find it. Both ducks walk to the center of the ring, and the other one happens to be there because it does the same.

![Games with contact when inputs are removed](/images/notes/microduck-fight-club/chart_navigate.png)

Blind to the opponent, the half-loss fighter even decided more of its games (43%) than with sight (37%).

Three things made this work: the ducks are told where the ring center is, they spawn mirrored around it, and they spawn facing each other.

And that is what I am going to fix next.

## What's next?

So far, no strikes or dodges have shown up. In the fights I went through frame by frame, the ducks walk into each other and lean until one tips.

Every fighter after the ring training still walks straight to the middle. Maybe the next act should start over from the walking policy, so the ducks do not inherit the walk-to-the-center habit from the ring training.

After writing most of this, I found out that [Duck Fight Club](https://duckfight.club/) already exists ([on Product Hunt](https://www.producthunt.com/products/duckfightclub)). You submit your policy, and it fights for the win in simulation. It is not affiliated with this project in any way.

It has a different rule where falling doesn't count as an out, only leaving the ring does. And that could be another interesting direction for the future, where the Microducks are allowed to recover from falling.
