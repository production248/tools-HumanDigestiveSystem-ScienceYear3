// All coordinates were calibrated against the supplied 1376 × 768 originals.
// The overview is the sole derived crop: original x=480,y=20,w=420,h=725.
export const overview = {
  source:'assets/anatomy/overview.jpg', original:'assets/source/digestive-system-overview.jpg',
  width:420,height:725,originalWidth:1376,originalHeight:768,crop:[480,20,420,725],
  organs:[
    {path:'M114 159 Q152 142 184 161 Q208 180 201 210 L184 211 Q179 190 160 193 L124 189 Z',label:[22,160],anchor:[145,174]},
    {path:'M192 209 Q207 229 212 259 L217 327 Q219 352 235 367 L225 379 Q206 362 205 329 L200 260 Q198 235 187 218 Z',label:[273,272],anchor:[209,286]},
    {path:'M226 365 Q263 347 276 381 Q284 417 244 437 Q204 449 181 430 Q174 420 182 408 Q214 418 223 389 Z',label:[18,379],anchor:[235,397]},
    {path:'M153 470 Q188 462 210 478 Q248 466 263 487 L268 531 Q241 557 207 549 Q165 554 149 526 Z',label:[270,488],anchor:[209,512]},
    {path:'M141 438 Q173 444 200 448 L255 428 Q282 426 287 450 L290 538 Q289 564 266 573 Q237 585 213 568 L213 551 Q248 565 266 545 L269 462 Q237 480 200 475 Q166 475 149 462 L150 528 Q164 548 147 554 Q125 551 128 527 L127 463 Q126 447 141 438 Z',label:[18,561],anchor:[139,502]},
    {path:'M206 556 Q225 552 229 574 L220 600 L217 627 Q211 634 202 626 L199 600 Q190 583 196 568 Z',label:[270,615],anchor:[210,605]}
  ],
  route:'M137 178 Q186 178 194 213 Q208 237 209 292 Q209 355 231 377 Q270 385 245 419 Q225 441 183 423 Q163 428 172 450 Q179 466 203 484 Q249 475 251 507 Q244 533 211 524 Q175 504 162 533 Q140 543 139 516 L141 461 Q192 486 261 447 Q278 453 278 487 L277 536 Q277 565 244 565 Q218 551 210 575 L210 622'
};
export const scenes = [
  {source:'digestive-mouth-cross-section.jpg',view:[370,250,670,400],
    clip:'M479 414 Q539 418 595 415 Q613 426 610 449 L502 452 Z',
    path:'M528 432 L572 432',anchor:[548,431]},
  {source:'digestive-oesophagus-cross-section.jpg',view:[490,100,420,650],
    clip:'M667 160 Q683 149 709 160 L703 420 Q704 579 749 678 Q757 691 743 701 L731 701 Q669 622 664 443 Z',
    path:'M687 180 C690 280 674 390 687 475 C694 576 708 633 739 680'},
  {source:'digestive-stomach-cross-section.jpg',view:[365,130,675,570],
    clip:'M752 238 Q779 239 806 220 Q872 183 916 248 Q966 337 908 437 Q842 548 720 568 Q594 594 548 505 Q531 463 497 477 Q465 499 464 541 L451 554 Q435 461 494 449 Q532 440 556 452 Q664 463 710 399 Q759 329 752 238 Z',
    path:'M790 285 C931 267 921 462 781 511 C661 575 559 472 657 461 C744 454 859 387 790 285',anchor:[769,446]},
  {source:'digestive-small-intestine-cross-section.jpg',view:[365,145,665,515],
    clip:'M575 443 Q589 460 607 458 Q651 410 675 461 Q686 485 654 511 Q627 541 651 551 Q680 557 703 521 Q733 488 744 446 Q758 414 783 432 Q795 474 830 487 L814 509 Q770 501 766 461 Q750 484 734 528 Q696 589 651 574 Q606 558 623 520 Q664 477 650 465 Q632 475 610 492 Q575 509 560 473 Z',
    path:'M578 465 C607 496 624 451 650 455 C703 458 606 529 649 552 C695 586 724 494 750 452 C784 410 770 482 814 497'},
  {source:'digestive-large-intestine-cross-section.jpg',view:[365,80,665,645],
    clip:'M913 209 Q941 211 960 200 Q950 233 962 248 Q945 269 960 290 Q944 313 957 333 Q942 354 957 379 Q942 400 962 420 Q951 439 966 460 Q948 485 961 503 Q949 527 958 540 Q944 555 943 578 Q928 596 902 604 Q887 620 848 628 L847 596 Q879 591 889 569 Q912 573 919 544 Q935 526 919 509 Q931 489 917 470 Q930 449 917 430 Q930 412 915 395 Q925 370 913 355 Q925 337 913 317 Q923 297 912 277 Q925 255 911 239 Z',
    path:'M940 219 C931 302 940 350 939 406 C944 485 947 550 922 570 Q902 609 860 612'},
  {source:'digestive-rectum-anus-cross-section.jpg',view:[490,290,400,360],
    clip:'M659 391 Q689 406 731 391 Q733 437 715 488 L704 532 L706 570 L679 570 L681 527 Q675 494 666 477 Q651 440 659 391 Z',
    path:'M691 411 C692 457 688 493 692 520 L692 564',opening:[692,572]}
].map(s=>({...s,source:'assets/source/'+s.source,width:1376,height:768}));
export const environment = {source:'assets/source/digestive-science-lab-background.jpg',working:'assets/backgrounds/lab.jpg',width:1376,height:768,crop:[0,0,1376,768]};
export const foodSheet = {
  source:'assets/source/digestive-food-stages-asset-sheet.jpg',width:1376,height:768,
  rows:['grape','biscuit','rice'],columns:['whole','fragments','bolus','mixture','residue'],
  columnX:[40,302,580,849,1150],columnWidth:[200,228,210,236,180],rowY:[32,282,540],rowHeight:[203,208,195],
  outputSize:[256,256],backgroundRemoval:'edge-connected with protected white-rice silhouette'
};
