/** Words that do not change what is asked. Every other word that a rule does not know makes it a question for the model. */
export const smallWords: ReadonlySet<string> = new Set(
  [
    // English. "s", "m" and "ve" are what is left of "what's", "I'm" and "we've".
    "a an the my our your is are was were am be been do does did has have had i we us me you it its that this these",
    "of for in on at to from by with about there here what which so far now yet already please can could tell say know",
    "want like bill bills record records household family s m ve re d ll hi hello ok okay any all total money",
    // Filipino
    "ang ng nang sa na mga ba po ho ay natin namin ko ka mo ikaw kita ito itong iyon yun yung ung yong si ni kay para",
    "ano anong alin aling pa tayo tayong kami kaming nating naming akin aking atin ating amin aming nila may mayroon meron",
    "mayroong merong noong nung noon ngayong nga pala lang lamang lahat paki pakisabi sabihin kong mong kung nasa ako",
    "gusto malaman bayan pera",
  ].flatMap((line) => line.split(" ")),
);
