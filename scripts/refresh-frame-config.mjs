// New supplied sheets: shoe trimaps calibrated in source-quadrant coordinates.
// This changes no canvas, anchor translation, animation timing or source JPG.
import {readFileSync,writeFileSync} from 'node:fs';
const path='scripts/eating-matte-config.json';
const config=JSON.parse(readFileSync(path,'utf8').replace(/^\uFEFF/,''));
const shoes={
 normal:[[[279,321,328,352],[332,328,370,358]],[[285,322,338,353],[342,328,381,359]],[[287,320,338,350],[333,329,371,358]],[[289,320,339,351],[341,327,381,358]]],
 fast:[[[280,321,330,352],[332,328,371,358]],[[286,322,338,353],[341,329,381,359]],[[288,319,339,350],[335,328,372,358]],[[289,320,339,351],[341,329,381,359]]],
 talking:[[[249,325,290,356],[277,320,326,349]],[[250,325,292,355],[278,320,329,349]],[[252,325,292,355],[279,321,329,350]],[[250,326,292,356],[280,321,332,350]]],
 running:[[[302,330,351,365],[434,271,470,326]],[[338,333,381,364],[368,279,398,331]],[[287,319,342,361],[417,244,454,294]],[[335,329,374,356],[353,306,399,355]]],
 jumping:[[[310,322,355,354],[360,328,403,360]],[[310,304,356,348],[365,302,400,348]],[[301,299,345,339],[358,298,398,339]],[[294,326,343,359],[342,327,389,365]]]
};
for(const a of config){if(a.id.endsWith('-static'))continue;const n=Number(a.id.split('-').at(-1))-1;
 a.shoes=shoes[a.behaviour][n].map(([x0,y0,x1,y1])=>[x0+5,y0,x1-5,y0,x1,y0+7,x1,y1-5,x1-5,y1,x0+5,y1,x0,y1-5,x0,y0+7]);
 a.backgroundPolygons=[];a.foregroundPolygons=[];a.backgroundSeeds=[];
 if(['normal','fast'].includes(a.behaviour)){
  const cy=[201,201,198,198][n];a.foregroundPolygons=[[330,cy-3,342,cy-3,345,cy+3,328,cy+3]];
 }
 if(a.behaviour==='talking')a.foregroundPolygons=[[305,199,315,199,317,204,304,204],[457,191,467,191,469,197,456,197]];
}
writeFileSync(path,JSON.stringify(config,null,2)+'\n');
