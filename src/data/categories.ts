import type { DialogueNode, Choice, NpcMood } from "../types/dialogue";

export type { NpcMood };

export interface Genre {
  id: string;
  label: string;
}

export const genres: Genre[] = [
  { id: "fantasy", label: "Fantasy" },
  { id: "sci-fi", label: "Sci-Fi" },
  { id: "modern", label: "Modern" },
  { id: "post-apocalyptic", label: "Post-Apocalyptic" },
  { id: "horror", label: "Horror" },
  { id: "cozy", label: "Cozy" },
  { id: "noir", label: "Noir" },
];

export interface StarterFlow {
  id: string;
  label: string;
  /** Small flow: nodes with ids 0,1,2,... and next_id referencing those or -1 */
  nodes: DialogueNode[];
  /** Tone variants by genre id; same structure as nodes, only text differs */
  genreOverrides?: Partial<Record<string, DialogueNode[]>>;
  /** Genre + mood variants; used when moodId is provided (e.g. quest flows) */
  genreMoodOverrides?: Partial<
    Record<string, Partial<Record<NpcMood, DialogueNode[]>>>
  >;
}

export interface Category {
  id: string;
  name: string;
  flows: StarterFlow[];
}

const MOOD_LABELS: Record<NpcMood, string> = {
  neutral: "Neutral",
  friendly: "Friendly",
  hostile: "Angry / Hostile",
};

/** Get standard quest line options for a flow node (genre + mood variants). */
export function getStandardQuestLines(
  flowId: string,
  nodeIndex: number,
  genreId: string
): { mood: NpcMood; label: string; line: string }[] {
  const flow = categories
    .flatMap((c) => c.flows)
    .find((f) => f.id === flowId);
  const byMood = flow?.genreMoodOverrides?.[genreId];
  if (!byMood) return [];
  const result: { mood: NpcMood; label: string; line: string }[] = [];
  (["neutral", "friendly", "hostile"] as const).forEach((mood) => {
    const nodes = byMood[mood];
    const node = nodes?.[nodeIndex];
    if (node?.npc_line) {
      result.push({ mood, label: MOOD_LABELS[mood], line: node.npc_line });
    }
  });
  return result;
}

/** Get nodes for a flow in the given genre and mood (uses override if present). */
export function getFlowNodesForGenre(
  flow: StarterFlow,
  genreId: string,
  moodId?: NpcMood
): DialogueNode[] {
  const moodNodes = flow.genreMoodOverrides?.[genreId]?.[moodId ?? "neutral"];
  if (moodNodes) return moodNodes;
  if (flow.genreOverrides?.[genreId]) return flow.genreOverrides[genreId];
  return flow.nodes;
}

/** Build flow nodes: ids 0,1,2... and choices with next_id already set (relative) */
function flow(
  steps: { npc_line: string; choices: Choice[] }[],
  npcName = "{npc}"
): DialogueNode[] {
  return steps.map((step, i) => ({
    id: i,
    npc_name: npcName,
    npc_line: step.npc_line,
    choices: step.choices,
  }));
}

export const categories: Category[] = [
  {
    id: "greetings",
    name: "Greetings",
    flows: [
      {
        id: "greet",
        label: "Greeting",
        nodes: flow([
          {
            npc_line: "Good day, {player_name}. How may I assist you?",
            choices: [
              { text: "I have a question.", next_id: 1 },
              { text: "Goodbye.", next_id: -1 },
            ],
          },
          {
            npc_line: "Of course. What would you like to know?",
            choices: [
              { text: "[Topic]", next_id: -1 },
              { text: "Never mind.", next_id: 0 },
            ],
          },
        ]),
        genreOverrides: {
          fantasy: flow([
            {
              npc_line: "Good morrow, {player_name}. How might I aid thee?",
              choices: [
                { text: "I have a question.", next_id: 1 },
                { text: "Farewell.", next_id: -1 },
              ],
            },
            {
              npc_line: "Speak, then. What dost thou wish to know?",
              choices: [
                { text: "[Topic]", next_id: -1 },
                { text: "Never mind.", next_id: 0 },
              ],
            },
          ]),
          "sci-fi": flow([
            {
              npc_line: "Greetings, {player_name}. State your request.",
              choices: [
                { text: "I have a question.", next_id: 1 },
                { text: "Disconnect.", next_id: -1 },
              ],
            },
            {
              npc_line: "Acknowledged. Specify your query.",
              choices: [
                { text: "[Topic]", next_id: -1 },
                { text: "Cancel.", next_id: 0 },
              ],
            },
          ]),
          modern: flow([
            {
              npc_line: "Hey, {player_name}. What's up?",
              choices: [
                { text: "I have a question.", next_id: 1 },
                { text: "Goodbye.", next_id: -1 },
              ],
            },
            {
              npc_line: "Sure. What do you want to know?",
              choices: [
                { text: "[Topic]", next_id: -1 },
                { text: "Never mind.", next_id: 0 },
              ],
            },
          ]),
          "post-apocalyptic": flow([
            {
              npc_line: "{player_name}. You're still breathing. What do you need?",
              choices: [
                { text: "I have a question.", next_id: 1 },
                { text: "Goodbye.", next_id: -1 },
              ],
            },
            {
              npc_line: "Make it quick. We don't have long.",
              choices: [
                { text: "[Topic]", next_id: -1 },
                { text: "Never mind.", next_id: 0 },
              ],
            },
          ]),
          horror: flow([
            {
              npc_line: "You've come... Good. {player_name}. What do you want?",
              choices: [
                { text: "I have a question.", next_id: 1 },
                { text: "Goodbye.", next_id: -1 },
              ],
            },
            {
              npc_line: "Ask. But some things are better left unknown.",
              choices: [
                { text: "[Topic]", next_id: -1 },
                { text: "Never mind.", next_id: 0 },
              ],
            },
          ]),
          cozy: flow([
            {
              npc_line: "Oh, hello {player_name}! So lovely to see you. How can I help?",
              choices: [
                { text: "I have a question.", next_id: 1 },
                { text: "Goodbye.", next_id: -1 },
              ],
            },
            {
              npc_line: "Of course, dear! What would you like to know?",
              choices: [
                { text: "[Topic]", next_id: -1 },
                { text: "Never mind.", next_id: 0 },
              ],
            },
          ]),
          noir: flow([
            {
              npc_line: "Evening, {player_name}. Make it quick.",
              choices: [
                { text: "I have a question.", next_id: 1 },
                { text: "Later.", next_id: -1 },
              ],
            },
            {
              npc_line: "Spill it.",
              choices: [
                { text: "[Topic]", next_id: -1 },
                { text: "Forget it.", next_id: 0 },
              ],
            },
          ]),
        },
      },
    ],
  },
  {
    id: "quest",
    name: "Quest",
    flows: [
      {
        id: "quest-offer-flow",
        label: "Quest offer (accept/decline)",
        nodes: flow([
          {
            npc_line:
              "I have a task that could use someone like you. Interested?",
            choices: [
              { text: "Tell me more.", next_id: 1 },
              { text: "Not right now.", next_id: 2 },
            ],
          },
          {
            npc_line:
              "Here's what I need... [Describe the task]. Can you do it?",
            choices: [
              { text: "I'll do it.", next_id: -1 },
              { text: "I'll pass.", next_id: 2 },
            ],
          },
          {
            npc_line: "Suit yourself. Come back if you change your mind.",
            choices: [{ text: "Goodbye.", next_id: -1 }],
          },
        ]),
        genreMoodOverrides: {
          fantasy: {
            neutral: flow([
              {
                npc_line:
                  "Greetings, {player_title}. A matter requires attention. Will you hear it?",
                choices: [
                  { text: "Speak.", next_id: 1 },
                  { text: "Not now.", next_id: 2 },
                ],
              },
              {
                npc_line:
                  "A task lies before you… [Quest Details]. Do you accept?",
                choices: [
                  { text: "I accept.", next_id: -1 },
                  { text: "I refuse.", next_id: 2 },
                ],
              },
              {
                npc_line: "Very well. Fate waits for no one.",
                choices: [{ text: "Leave.", next_id: -1 }],
              },
            ]),
            friendly: flow([
              {
                npc_line:
                  "Well met, {player_name}! Care to help me with something?",
                choices: [
                  { text: "Of course.", next_id: 1 },
                  { text: "Maybe later.", next_id: 2 },
                ],
              },
              {
                npc_line:
                  "Wonderful! Here's the situation… [Quest Details].",
                choices: [{ text: "I'll handle it.", next_id: -1 }],
              },
              {
                npc_line: "No worries, friend. I'll be here.",
                choices: [{ text: "Goodbye.", next_id: -1 }],
              },
            ]),
            hostile: flow([
              {
                npc_line:
                  "You. {player_name}. I need something done.",
                choices: [
                  { text: "What is it?", next_id: 1 },
                  { text: "Not interested.", next_id: 2 },
                ],
              },
              {
                npc_line:
                  "Handle this… [Quest Details]. Don't fail.",
                choices: [{ text: "Fine.", next_id: -1 }],
              },
              {
                npc_line: "Then stay out of my way.",
                choices: [{ text: "Leave.", next_id: -1 }],
              },
            ]),
          },
          "sci-fi": {
            neutral: flow([
              {
                npc_line: "Requesting assistance. Do you accept transmission?",
                choices: [
                  { text: "Receive details.", next_id: 1 },
                  { text: "Decline.", next_id: 2 },
                ],
              },
              {
                npc_line:
                  "Objective: [Quest Details]. Confirm participation.",
                choices: [{ text: "Confirmed.", next_id: -1 }],
              },
              {
                npc_line: "Acknowledged.",
                choices: [{ text: "Disconnect.", next_id: -1 }],
              },
            ]),
            hostile: flow([
              {
                npc_line: "You are required for an operation.",
                choices: [
                  { text: "Explain.", next_id: 1 },
                  { text: "No.", next_id: 2 },
                ],
              },
              {
                npc_line:
                  "Objective: [Quest Details]. Compliance expected.",
                choices: [{ text: "Understood.", next_id: -1 }],
              },
              {
                npc_line: "Noncompliance logged.",
                choices: [{ text: "Leave.", next_id: -1 }],
              },
            ]),
          },
          modern: {
            friendly: flow([
              {
                npc_line: "Hey {player_name}, can you help me out?",
                choices: [
                  { text: "Sure.", next_id: 1 },
                  { text: "Busy.", next_id: 2 },
                ],
              },
              {
                npc_line:
                  "Awesome. Here's the deal… [Quest Details].",
                choices: [{ text: "Got it.", next_id: -1 }],
              },
              {
                npc_line: "Alright, maybe later.",
                choices: [{ text: "Later.", next_id: -1 }],
              },
            ]),
          },
          "post-apocalyptic": {
            neutral: flow([
              {
                npc_line: "Got a job. Risky, but worth it.",
                choices: [
                  { text: "Details?", next_id: 1 },
                  { text: "No thanks.", next_id: 2 },
                ],
              },
              {
                npc_line: "[Quest Details]. You in?",
                choices: [{ text: "I'm in.", next_id: -1 }],
              },
              {
                npc_line: "Suit yourself.",
                choices: [{ text: "Leave.", next_id: -1 }],
              },
            ]),
          },
          cozy: {
            friendly: flow([
              {
                npc_line:
                  "Oh {player_name}! Could you help me with something small?",
                choices: [
                  { text: "Of course 😊", next_id: 1 },
                  { text: "Maybe later.", next_id: 2 },
                ],
              },
              {
                npc_line:
                  "Thank you! Just this little thing… [Quest Details].",
                choices: [{ text: "Happy to help.", next_id: -1 }],
              },
              {
                npc_line: "That's okay!",
                choices: [{ text: "Bye!", next_id: -1 }],
              },
            ]),
          },
          noir: {
            neutral: flow([
              {
                npc_line: "Got a situation, {player_name}. Interested?",
                choices: [
                  { text: "Talk.", next_id: 1 },
                  { text: "Not my problem.", next_id: 2 },
                ],
              },
              {
                npc_line: "[Quest Details]. You game?",
                choices: [{ text: "I'm listening.", next_id: -1 }],
              },
              {
                npc_line: "Yeah… figures.",
                choices: [{ text: "Leave.", next_id: -1 }],
              },
            ]),
          },
        },
      },
      {
        id: "quest-complete-flow",
        label: "Quest complete + reward",
        nodes: flow([
          {
            npc_line: "You did it! Thank you. Here's your reward.",
            choices: [
              { text: "Thanks!", next_id: 1 },
              { text: "Anything else?", next_id: -1 },
            ],
          },
          {
            npc_line: "Good luck out there.",
            choices: [{ text: "You too.", next_id: -1 }],
          },
        ]),
        genreMoodOverrides: {
          fantasy: {
            neutral: flow([
              {
                npc_line: "The task is finished, then?",
                choices: [
                  { text: "Yes.", next_id: 1 },
                  { text: "About that…", next_id: -1 },
                ],
              },
              {
                npc_line: "You have done well. Accept your reward.",
                choices: [{ text: "Thank you.", next_id: -1 }],
              },
            ]),
            friendly: flow([
              {
                npc_line:
                  "{player_name}! You did it! I knew you would!",
                choices: [
                  { text: "Happy to help.", next_id: 1 },
                  { text: "Reward?", next_id: 1 },
                ],
              },
              {
                npc_line: "Here, you've earned this.",
                choices: [{ text: "Thanks!", next_id: -1 }],
              },
            ]),
            hostile: flow([
              {
                npc_line: "…So you didn't mess it up.",
                choices: [{ text: "It's done.", next_id: 1 }],
              },
              {
                npc_line: "Take your payment and go.",
                choices: [{ text: "Fine.", next_id: -1 }],
              },
            ]),
          },
          "sci-fi": {
            friendly: flow([
              {
                npc_line: "Outstanding work, {player_name}!",
                choices: [{ text: "Glad to help.", next_id: 1 }],
              },
              {
                npc_line: "Reward transferred successfully.",
                choices: [{ text: "Perfect.", next_id: -1 }],
              },
            ]),
          },
          modern: {
            hostile: flow([
              {
                npc_line: "Took you long enough.",
                choices: [{ text: "It's done.", next_id: 1 }],
              },
              {
                npc_line: "Yeah, yeah. Here.",
                choices: [{ text: "Whatever.", next_id: -1 }],
              },
            ]),
          },
          horror: {
            friendly: flow([
              {
                npc_line: "You did wonderfully…",
                choices: [{ text: "…Thanks?", next_id: 1 }],
              },
              {
                npc_line: "We are so pleased with you.",
                choices: [{ text: "Leave quietly.", next_id: -1 }],
              },
            ]),
          },
        },
      },
    ],
  },
  {
    id: "goodbye",
    name: "Goodbye",
    flows: [
      {
        id: "farewell",
        label: "Farewell",
        nodes: flow([
          {
            npc_line: "Goodbye.",
            choices: [{ text: "Bye.", next_id: -1 }],
          },
        ]),
      },
    ],
  },
  {
    id: "services",
    name: "Services",
    flows: [
      {
        id: "service-shop-flow",
        label: "Shop (browse + back)",
        nodes: flow([
          {
            npc_line: "Take a look at my wares. Buy or sell?",
            choices: [
              { text: "Show me what you have.", next_id: 1 },
              { text: "Maybe later.", next_id: -1 },
            ],
          },
          {
            npc_line: "[Shop interface - customize]. Need anything else?",
            choices: [
              { text: "That's all.", next_id: 0 },
              { text: "Goodbye.", next_id: -1 },
            ],
          },
        ]),
        genreMoodOverrides: {
          fantasy: {
            neutral: flow([
              {
                npc_line: "Care to browse my wares, {player_title}?",
                choices: [
                  { text: "Show me what you have.", next_id: 1 },
                  { text: "Not now.", next_id: -1 },
                ],
              },
              {
                npc_line: "Anything else?",
                choices: [
                  { text: "Let me see again.", next_id: 0 },
                  { text: "Farewell.", next_id: -1 },
                ],
              },
            ]),
            friendly: flow([
              {
                npc_line: "Ah, {player_name}! Just the hero I hoped to see!",
                choices: [
                  { text: "Let's trade.", next_id: 1 },
                  { text: "Maybe later.", next_id: -1 },
                ],
              },
              {
                npc_line: "May these goods serve you well!",
                choices: [
                  { text: "Thanks!", next_id: -1 },
                  { text: "Show me more.", next_id: 0 },
                ],
              },
            ]),
            hostile: flow([
              {
                npc_line: "Buy something or move along.",
                choices: [
                  { text: "Show me your goods.", next_id: 1 },
                  { text: "Forget it.", next_id: -1 },
                ],
              },
              {
                npc_line: "Done?",
                choices: [
                  { text: "Yes.", next_id: -1 },
                  { text: "Not yet.", next_id: 0 },
                ],
              },
            ]),
          },
          "sci-fi": {
            neutral: flow([
              {
                npc_line: "Trade interface available.",
                choices: [
                  { text: "Open shop.", next_id: 1 },
                  { text: "Cancel.", next_id: -1 },
                ],
              },
              {
                npc_line: "Transaction complete.",
                choices: [
                  { text: "Continue trading.", next_id: 0 },
                  { text: "Disconnect.", next_id: -1 },
                ],
              },
            ]),
            friendly: flow([
              {
                npc_line: "Hey {player_name}! Upgrading your loadout today?",
                choices: [
                  { text: "Let's see what's available.", next_id: 1 },
                  { text: "Not now.", next_id: -1 },
                ],
              },
              {
                npc_line: "Pleasure doing business!",
                choices: [
                  { text: "Later.", next_id: -1 },
                  { text: "Browse again.", next_id: 0 },
                ],
              },
            ]),
            hostile: flow([
              {
                npc_line: "State purchase intent.",
                choices: [
                  { text: "Show inventory.", next_id: 1 },
                  { text: "Never mind.", next_id: -1 },
                ],
              },
              {
                npc_line: "Make further selections or leave.",
                choices: [
                  { text: "Continue.", next_id: 0 },
                  { text: "Exit.", next_id: -1 },
                ],
              },
            ]),
          },
          modern: {
            neutral: flow([
              {
                npc_line: "Looking to buy or sell?",
                choices: [
                  { text: "Show me what you have.", next_id: 1 },
                  { text: "Maybe later.", next_id: -1 },
                ],
              },
              {
                npc_line: "Anything else?",
                choices: [
                  { text: "Yeah.", next_id: 0 },
                  { text: "That's all.", next_id: -1 },
                ],
              },
            ]),
            friendly: flow([
              {
                npc_line: "Hey {player_name}! Check out the new stuff!",
                choices: [
                  { text: "Let me see.", next_id: 1 },
                  { text: "Just browsing.", next_id: -1 },
                ],
              },
              {
                npc_line: "Good choice!",
                choices: [
                  { text: "Thanks.", next_id: -1 },
                  { text: "Show me more.", next_id: 0 },
                ],
              },
            ]),
            hostile: flow([
              {
                npc_line: "You buying or not?",
                choices: [
                  { text: "Relax, show me.", next_id: 1 },
                  { text: "I'm leaving.", next_id: -1 },
                ],
              },
              {
                npc_line: "Hurry up next time.",
                choices: [{ text: "Bye.", next_id: -1 }],
              },
            ]),
          },
          "post-apocalyptic": {
            neutral: flow([
              {
                npc_line: "Got supplies. Interested?",
                choices: [
                  { text: "Let me see.", next_id: 1 },
                  { text: "No.", next_id: -1 },
                ],
              },
              {
                npc_line: "That all?",
                choices: [
                  { text: "Yeah.", next_id: -1 },
                  { text: "Show me again.", next_id: 0 },
                ],
              },
            ]),
            friendly: flow([
              {
                npc_line: "Good to see you alive, {player_name}. Need anything?",
                choices: [
                  { text: "Show me what you've got.", next_id: 1 },
                  { text: "I'm good.", next_id: -1 },
                ],
              },
              {
                npc_line: "Stay safe out there.",
                choices: [{ text: "Always.", next_id: -1 }],
              },
            ]),
            hostile: flow([
              {
                npc_line: "Don't waste my time.",
                choices: [
                  { text: "Show goods.", next_id: 1 },
                  { text: "Forget it.", next_id: -1 },
                ],
              },
              {
                npc_line: "Take it and go.",
                choices: [{ text: "Fine.", next_id: -1 }],
              },
            ]),
          },
          horror: {
            neutral: flow([
              {
                npc_line: "You seek… items?",
                choices: [
                  { text: "Show me.", next_id: 1 },
                  { text: "No thanks…", next_id: -1 },
                ],
              },
              {
                npc_line: "Choose quickly…",
                choices: [
                  { text: "Continue.", next_id: 0 },
                  { text: "Leave.", next_id: -1 },
                ],
              },
            ]),
            friendly: flow([
              {
                npc_line: "Oh good… a customer…",
                choices: [
                  { text: "Let me see your wares…", next_id: 1 },
                  { text: "I changed my mind.", next_id: -1 },
                ],
              },
              {
                npc_line: "Come again…",
                choices: [{ text: "…Sure.", next_id: -1 }],
              },
            ]),
            hostile: flow([
              {
                npc_line: "You should not be here.",
                choices: [
                  { text: "Just show me the items.", next_id: 1 },
                  { text: "I'm leaving.", next_id: -1 },
                ],
              },
              {
                npc_line: "Leave.",
                choices: [{ text: "Leave.", next_id: -1 }],
              },
            ]),
          },
          cozy: {
            neutral: flow([
              {
                npc_line: "Feel free to look around 😊",
                choices: [
                  { text: "Open shop.", next_id: 1 },
                  { text: "Maybe later.", next_id: -1 },
                ],
              },
              {
                npc_line: "Anything else?",
                choices: [
                  { text: "Browse more.", next_id: 0 },
                  { text: "All good!", next_id: -1 },
                ],
              },
            ]),
            friendly: flow([
              {
                npc_line: "Hi {player_name}! Found something you like?",
                choices: [
                  { text: "Show me your items!", next_id: 1 },
                  { text: "Just saying hi!", next_id: -1 },
                ],
              },
              {
                npc_line: "Thanks for stopping by!",
                choices: [{ text: "Bye!", next_id: -1 }],
              },
            ]),
            hostile: flow([
              {
                npc_line: "Please be gentle with the merchandise…",
                choices: [
                  { text: "Show shop.", next_id: 1 },
                  { text: "Okay…", next_id: -1 },
                ],
              },
              {
                npc_line: "Take care.",
                choices: [{ text: "Take care.", next_id: -1 }],
              },
            ]),
          },
          noir: {
            neutral: flow([
              {
                npc_line: "Looking to make a deal?",
                choices: [
                  { text: "Show me what you got.", next_id: 1 },
                  { text: "Not today.", next_id: -1 },
                ],
              },
              {
                npc_line: "We square?",
                choices: [
                  { text: "Yeah.", next_id: -1 },
                  { text: "Let me see again.", next_id: 0 },
                ],
              },
            ]),
            friendly: flow([
              {
                npc_line: "For you, {player_name}, always the best prices.",
                choices: [
                  { text: "Let's see them.", next_id: 1 },
                  { text: "Maybe later.", next_id: -1 },
                ],
              },
              {
                npc_line: "Pleasure as always.",
                choices: [{ text: "Later.", next_id: -1 }],
              },
            ]),
            hostile: flow([
              {
                npc_line: "Buy something or beat it.",
                choices: [
                  { text: "Show goods.", next_id: 1 },
                  { text: "I'm gone.", next_id: -1 },
                ],
              },
              {
                npc_line: "Scram.",
                choices: [{ text: "Scram.", next_id: -1 }],
              },
            ]),
          },
        },
      },
      {
        id: "service-info-flow",
        label: "Information",
        nodes: flow([
          {
            npc_line: "What would you like to know?",
            choices: [
              { text: "[Ask topic]", next_id: -1 },
              { text: "Never mind.", next_id: -1 },
            ],
          },
        ]),
        genreMoodOverrides: {
          fantasy: {
            neutral: flow([
              {
                npc_line: "What knowledge do you seek?",
                choices: [
                  { text: "[Ask topic]", next_id: -1 },
                  { text: "Never mind.", next_id: -1 },
                ],
              },
            ]),
            friendly: flow([
              {
                npc_line: "Ask freely, friend!",
                choices: [
                  { text: "[Ask topic]", next_id: -1 },
                  { text: "Never mind.", next_id: -1 },
                ],
              },
            ]),
            hostile: flow([
              {
                npc_line: "Speak your question and be done.",
                choices: [
                  { text: "[Ask topic]", next_id: -1 },
                  { text: "Never mind.", next_id: -1 },
                ],
              },
            ]),
          },
          "sci-fi": {
            neutral: flow([
              {
                npc_line: "Specify information request.",
                choices: [
                  { text: "[Ask topic]", next_id: -1 },
                  { text: "Never mind.", next_id: -1 },
                ],
              },
            ]),
            friendly: flow([
              {
                npc_line: "Happy to assist, {player_name}!",
                choices: [
                  { text: "[Ask topic]", next_id: -1 },
                  { text: "Never mind.", next_id: -1 },
                ],
              },
            ]),
            hostile: flow([
              {
                npc_line: "Query quickly.",
                choices: [
                  { text: "[Ask topic]", next_id: -1 },
                  { text: "Never mind.", next_id: -1 },
                ],
              },
            ]),
          },
          modern: {
            neutral: flow([
              {
                npc_line: "What do you need?",
                choices: [
                  { text: "[Ask topic]", next_id: -1 },
                  { text: "Never mind.", next_id: -1 },
                ],
              },
            ]),
            friendly: flow([
              {
                npc_line: "Sure, what's up?",
                choices: [
                  { text: "[Ask topic]", next_id: -1 },
                  { text: "Never mind.", next_id: -1 },
                ],
              },
            ]),
            hostile: flow([
              {
                npc_line: "Yeah?",
                choices: [
                  { text: "[Ask topic]", next_id: -1 },
                  { text: "Never mind.", next_id: -1 },
                ],
              },
            ]),
          },
          "post-apocalyptic": {
            neutral: flow([
              {
                npc_line: "What are you looking for?",
                choices: [
                  { text: "[Ask topic]", next_id: -1 },
                  { text: "Never mind.", next_id: -1 },
                ],
              },
            ]),
            friendly: flow([
              {
                npc_line: "Need help surviving?",
                choices: [
                  { text: "[Ask topic]", next_id: -1 },
                  { text: "Never mind.", next_id: -1 },
                ],
              },
            ]),
            hostile: flow([
              {
                npc_line: "Make it quick.",
                choices: [
                  { text: "[Ask topic]", next_id: -1 },
                  { text: "Never mind.", next_id: -1 },
                ],
              },
            ]),
          },
          horror: {
            neutral: flow([
              {
                npc_line: "You wish to know…?",
                choices: [
                  { text: "[Ask topic]", next_id: -1 },
                  { text: "Never mind.", next_id: -1 },
                ],
              },
            ]),
            friendly: flow([
              {
                npc_line: "Questions… how delightful…",
                choices: [
                  { text: "[Ask topic]", next_id: -1 },
                  { text: "Never mind.", next_id: -1 },
                ],
              },
            ]),
            hostile: flow([
              {
                npc_line: "Leave.",
                choices: [
                  { text: "[Ask topic]", next_id: -1 },
                  { text: "Never mind.", next_id: -1 },
                ],
              },
            ]),
          },
          cozy: {
            neutral: flow([
              {
                npc_line: "Oh! Curious about something?",
                choices: [
                  { text: "[Ask topic]", next_id: -1 },
                  { text: "Never mind.", next_id: -1 },
                ],
              },
            ]),
            friendly: flow([
              {
                npc_line: "Ask anything 😊",
                choices: [
                  { text: "[Ask topic]", next_id: -1 },
                  { text: "Never mind.", next_id: -1 },
                ],
              },
            ]),
            hostile: flow([
              {
                npc_line: "Yes?",
                choices: [
                  { text: "[Ask topic]", next_id: -1 },
                  { text: "Never mind.", next_id: -1 },
                ],
              },
            ]),
          },
          noir: {
            neutral: flow([
              {
                npc_line: "Information isn't free.",
                choices: [
                  { text: "[Ask topic]", next_id: -1 },
                  { text: "Never mind.", next_id: -1 },
                ],
              },
            ]),
            friendly: flow([
              {
                npc_line: "What's on your mind, kid?",
                choices: [
                  { text: "[Ask topic]", next_id: -1 },
                  { text: "Never mind.", next_id: -1 },
                ],
              },
            ]),
            hostile: flow([
              {
                npc_line: "Talk.",
                choices: [
                  { text: "[Ask topic]", next_id: -1 },
                  { text: "Never mind.", next_id: -1 },
                ],
              },
            ]),
          },
        },
      },
    ],
  },
  {
    id: "flavor",
    name: "Flavor / Utility",
    flows: [
      {
        id: "flavor-raincheck",
        label: "Rain check",
        nodes: flow([
          {
            npc_line: "Perhaps another time. Let me know when you're ready.",
            choices: [{ text: "[Back]", next_id: -1 }],
          },
        ]),
        genreMoodOverrides: {
          fantasy: {
            neutral: flow([
              { npc_line: "Very well. Return when you are prepared.", choices: [{ text: "[Back]", next_id: -1 }] },
            ]),
            friendly: flow([
              { npc_line: "No worries, {player_name}! I'll be here 😊", choices: [{ text: "[Back]", next_id: -1 }] },
            ]),
            hostile: flow([
              { npc_line: "Then begone.", choices: [{ text: "[Back]", next_id: -1 }] },
            ]),
          },
          "sci-fi": {
            neutral: flow([
              { npc_line: "Request postponed.", choices: [{ text: "[Back]", next_id: -1 }] },
            ]),
            friendly: flow([
              { npc_line: "No problem, {player_name}. Ping me anytime.", choices: [{ text: "[Back]", next_id: -1 }] },
            ]),
            hostile: flow([
              { npc_line: "Acknowledged. Ending exchange.", choices: [{ text: "[Back]", next_id: -1 }] },
            ]),
          },
          modern: {
            neutral: flow([
              { npc_line: "Alright. Maybe later.", choices: [{ text: "[Back]", next_id: -1 }] },
            ]),
            friendly: flow([
              { npc_line: "No rush!", choices: [{ text: "[Back]", next_id: -1 }] },
            ]),
            hostile: flow([
              { npc_line: "Yeah, whatever.", choices: [{ text: "[Back]", next_id: -1 }] },
            ]),
          },
          "post-apocalyptic": {
            neutral: flow([
              { npc_line: "Your choice. Survive out there.", choices: [{ text: "[Back]", next_id: -1 }] },
            ]),
            friendly: flow([
              { npc_line: "Stay safe, {player_name}.", choices: [{ text: "[Back]", next_id: -1 }] },
            ]),
            hostile: flow([
              { npc_line: "Then move along.", choices: [{ text: "[Back]", next_id: -1 }] },
            ]),
          },
          horror: {
            neutral: flow([
              { npc_line: "Very well… for now…", choices: [{ text: "[Back]", next_id: -1 }] },
            ]),
            friendly: flow([
              { npc_line: "Take your time… we're always here…", choices: [{ text: "[Back]", next_id: -1 }] },
            ]),
            hostile: flow([
              { npc_line: "Leave.", choices: [{ text: "[Back]", next_id: -1 }] },
            ]),
          },
          cozy: {
            neutral: flow([
              { npc_line: "That's okay!", choices: [{ text: "[Back]", next_id: -1 }] },
            ]),
            friendly: flow([
              { npc_line: "No problem, friend!", choices: [{ text: "[Back]", next_id: -1 }] },
            ]),
            hostile: flow([
              { npc_line: "Oh… alright then.", choices: [{ text: "[Back]", next_id: -1 }] },
            ]),
          },
          noir: {
            neutral: flow([
              { npc_line: "Suit yourself.", choices: [{ text: "[Back]", next_id: -1 }] },
            ]),
            friendly: flow([
              { npc_line: "No pressure.", choices: [{ text: "[Back]", next_id: -1 }] },
            ]),
            hostile: flow([
              { npc_line: "Yeah. Beat it.", choices: [{ text: "[Back]", next_id: -1 }] },
            ]),
          },
        },
      },
      {
        id: "flavor-topic",
        label: "Open question",
        nodes: flow([
          {
            npc_line: "What would you like to discuss?",
            choices: [
              { text: "[Add topic]", next_id: -1 },
              { text: "Never mind.", next_id: -1 },
            ],
          },
        ]),
        genreMoodOverrides: {
          fantasy: {
            neutral: flow([
              { npc_line: "What troubles your mind?", choices: [{ text: "[Ask topic]", next_id: -1 }, { text: "Never mind.", next_id: -1 }] },
            ]),
            friendly: flow([
              { npc_line: "Ask anything, {player_name}!", choices: [{ text: "[Ask topic]", next_id: -1 }, { text: "Never mind.", next_id: -1 }] },
            ]),
            hostile: flow([
              { npc_line: "Be quick.", choices: [{ text: "[Ask topic]", next_id: -1 }, { text: "Never mind.", next_id: -1 }] },
            ]),
          },
          "sci-fi": {
            neutral: flow([
              { npc_line: "State query.", choices: [{ text: "[Ask topic]", next_id: -1 }, { text: "Never mind.", next_id: -1 }] },
            ]),
            friendly: flow([
              { npc_line: "What can I help you with?", choices: [{ text: "[Ask topic]", next_id: -1 }, { text: "Never mind.", next_id: -1 }] },
            ]),
            hostile: flow([
              { npc_line: "Query now.", choices: [{ text: "[Ask topic]", next_id: -1 }, { text: "Never mind.", next_id: -1 }] },
            ]),
          },
          modern: {
            neutral: flow([
              { npc_line: "What do you want to talk about?", choices: [{ text: "[Ask topic]", next_id: -1 }, { text: "Never mind.", next_id: -1 }] },
            ]),
            friendly: flow([
              { npc_line: "What's on your mind?", choices: [{ text: "[Ask topic]", next_id: -1 }, { text: "Never mind.", next_id: -1 }] },
            ]),
            hostile: flow([
              { npc_line: "What?", choices: [{ text: "[Ask topic]", next_id: -1 }, { text: "Never mind.", next_id: -1 }] },
            ]),
          },
          "post-apocalyptic": {
            neutral: flow([
              { npc_line: "What do you need?", choices: [{ text: "[Ask topic]", next_id: -1 }, { text: "Never mind.", next_id: -1 }] },
            ]),
            friendly: flow([
              { npc_line: "Need help?", choices: [{ text: "[Ask topic]", next_id: -1 }, { text: "Never mind.", next_id: -1 }] },
            ]),
            hostile: flow([
              { npc_line: "Spit it out.", choices: [{ text: "[Ask topic]", next_id: -1 }, { text: "Never mind.", next_id: -1 }] },
            ]),
          },
          horror: {
            neutral: flow([
              { npc_line: "What is it you seek to know…?", choices: [{ text: "[Ask topic]", next_id: -1 }, { text: "Never mind.", next_id: -1 }] },
            ]),
            friendly: flow([
              { npc_line: "Questions… delightful…", choices: [{ text: "[Ask topic]", next_id: -1 }, { text: "Never mind.", next_id: -1 }] },
            ]),
            hostile: flow([
              { npc_line: "Leave.", choices: [{ text: "[Ask topic]", next_id: -1 }, { text: "Never mind.", next_id: -1 }] },
            ]),
          },
          cozy: {
            neutral: flow([
              { npc_line: "Oh! Curious about something?", choices: [{ text: "[Ask topic]", next_id: -1 }, { text: "Never mind.", next_id: -1 }] },
            ]),
            friendly: flow([
              { npc_line: "Ask anything 😊", choices: [{ text: "[Ask topic]", next_id: -1 }, { text: "Never mind.", next_id: -1 }] },
            ]),
            hostile: flow([
              { npc_line: "What now?", choices: [{ text: "[Ask topic]", next_id: -1 }, { text: "Never mind.", next_id: -1 }] },
            ]),
          },
          noir: {
            neutral: flow([
              { npc_line: "What's your question?", choices: [{ text: "[Ask topic]", next_id: -1 }, { text: "Never mind.", next_id: -1 }] },
            ]),
            friendly: flow([
              { npc_line: "What's on your mind, kid?", choices: [{ text: "[Ask topic]", next_id: -1 }, { text: "Never mind.", next_id: -1 }] },
            ]),
            hostile: flow([
              { npc_line: "Make it quick.", choices: [{ text: "[Ask topic]", next_id: -1 }, { text: "Never mind.", next_id: -1 }] },
            ]),
          },
        },
      },
    ],
  },
];
