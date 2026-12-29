// The weekly climb, Monday first. `par` is the shortest possible number of tilts.
// `wander` is roughly how many tilts aimless play should need: enough to reward
// thinking, not so many that the bottle becomes a needle in a haystack.
module.exports=[
  {day:'Monday',w:5,h:5,walls:4,parts:'hbl',min:4,max:5,wander:70},
  {day:'Tuesday',w:5,h:5,walls:5,parts:'hbl',min:6,max:7,wander:110},
  {day:'Wednesday',w:5,h:5,walls:4,parts:'hblc',min:6,max:7,wander:140},
  {day:'Thursday',w:5,h:6,walls:6,parts:'hbl',min:8,max:9,wander:180},
  {day:'Friday',w:5,h:6,walls:7,parts:'hbl',min:10,max:11,wander:220},
  {day:'Saturday',w:5,h:6,walls:6,parts:'hblc',min:9,max:11,wander:220},
  {day:'Sunday',w:6,h:6,walls:9,parts:'hbl',min:12,max:14,wander:260}
];
