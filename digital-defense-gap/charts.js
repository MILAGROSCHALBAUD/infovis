// Adaptación web de las visualizaciones desarrolladas en Observable.
// Ambas leen el mismo CSV maestro; la cartografía se utiliza solo como geometría.
const colors = {T1:"#22B8A7",T2:"#5BA9D5",T3:"#A2AABB",T4:"#E9AA49",T5:"#E46D76"};
const tiers = {T1:"Referente",T2:"Avanzado",T3:"En consolidación",T4:"En evolución",T5:"En construcción"};
const pillars = [{key:"legal",label:"Legal"},{key:"technical",label:"Técnico"},{key:"organizational",label:"Organizacional"},{key:"capacity",label:"Capacidades"},{key:"cooperation",label:"Cooperación"}];
const fmt = (v,d=2)=>v==null||!Number.isFinite(v)?"Sin datos":v.toLocaleString("es-AR",{minimumFractionDigits:d,maximumFractionDigits:d});
function filter(parent,label,options){
  const group=parent.append("label").text(label);
  const select=group.append("select").attr("aria-label",label);
  select.selectAll("option").data(options).join("option").attr("value",d=>d.value).text(d=>d.label);
  return select;
}
function legend(root,map=false){
  const l=root.append("div").attr("class","legend");
  const entries=Object.entries(colors).map(([key,color])=>({key,color,label:key+" · "+tiers[key]}));
  if(map)entries.push({key:"none",color:"#566176",label:"Sin datos"});
  const items=l.selectAll("span").data(entries).join("span");
  items.append("i").style("background",d=>d.color);
  items.append("span").text(d=>d.label);
}
function panelDetails(panel,d,bars=false){
  panel.selectAll("*").remove();
  if(!d){panel.append("p").text("Sin datos disponibles para esta geometría.");return;}
  panel.append("h4").text(d.country);
  panel.append("p").style("color",colors[d.tier]).text(d.tier+" · "+tiers[d.tier]);
  panel.append("div").attr("class","metric").style("color",colors[d.tier]).text(fmt(d.gci,1));
  panel.append("p").text("GCI / 100 · "+d.region);
  if(!bars){panel.append("p").text("Usuarios de Internet: "+(d.internet_pct==null?"Sin datos":fmt(d.internet_pct,1)+"%"));return;}
  pillars.forEach(p=>{
    const n=d[p.key],row=panel.append("div").attr("class","bar-label");
    row.append("span").text(p.label);
    row.append("strong").text(fmt(n)+" / 20");
    panel.append("div").attr("class","bar").append("i").style("width",(n==null?0:n/20*100)+"%").style("background",colors[d.tier]);
  });
}
function makeGlobe(root,data,world){
  root.selectAll("*").remove();
  root.append("h3").text("The Cybersecurity Globe");
  root.append("p").attr("class","sub").text("Nivel de compromiso nacional con la ciberseguridad · 2024");
  legend(root,true);
  const features=topojson.feature(world,world.objects.countries).features;
  const lookup=new Map(data.map(d=>[Number(d.iso_numeric),d]));
  const geometry=new Map(features.filter(f=>f.id!=null).map(f=>[Number(f.id),f]));
  const byCode=new Map(data.map(d=>[d.iso3,d]));
  const options=data.slice().sort((a,b)=>a.country.localeCompare(b.country)).map(d=>({value:d.iso3,label:d.country}));
  const controls=root.append("div").attr("class","controls");
  const select=filter(controls,"Buscar o seleccionar una economía",options);
  const reset=controls.append("button").attr("type","button").text("Centrar en Argentina");
  const layout=root.append("div").attr("class","globe-layout");
  const svg=layout.append("svg").attr("viewBox","0 0 480 480").attr("role","img").attr("aria-label","Globo terrestre interactivo coloreado por nivel ITU").style("cursor","grab");
  const panel=layout.append("div").attr("class","panel").attr("aria-live","polite");
  const projection=d3.geoOrthographic().scale(220).translate([240,240]).rotate([64,35]).clipAngle(90);
  const path=d3.geoPath(projection);
  const ocean=svg.append("path").datum({type:"Sphere"}).attr("fill","#142744").attr("stroke","#5ba9d5").attr("stroke-width",1);
  const grid=svg.append("path").datum(d3.geoGraticule10()).attr("fill","none").attr("stroke","#49617D").attr("stroke-opacity",.4).attr("stroke-width",.55);
  let selected="ARG",selCentroid=null,interacted=false,auto=null,visible=true;
  // Animaciones: se desactivan si la persona pidió movimiento reducido.
  const reduce=!!(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const animate=!reduce&&"IntersectionObserver" in window;
  const tierFill=f=>colors[lookup.get(Number(f.id))?.tier]||"#566176";
  const land=svg.append("g").selectAll("path").data(features).join("path").attr("fill",animate?"#33425e":tierFill).style("cursor","pointer");
  land.append("title").text(f=>{const d=lookup.get(Number(f.id));return d?d.country+" · "+d.tier+" · GCI "+fmt(d.gci):f.properties?.name+" · Sin datos";});
  const ring=svg.append("circle").attr("r",0).attr("fill","none").attr("stroke-width",2).attr("stroke-opacity",0).attr("pointer-events","none").style("display","none");
  function placeRing(){
    if(!selCentroid||!selected){ring.style("display","none");return;}
    const rot=projection.rotate(),p=projection(selCentroid);
    const front=d3.geoDistance(selCentroid,[-rot[0],-rot[1]])<Math.PI/2-.05;
    ring.style("display",front&&p?null:"none");
    if(p)ring.attr("cx",p[0]).attr("cy",p[1]);
  }
  function redraw(){
    ocean.attr("d",path);grid.attr("d",path);land.attr("d",path).attr("stroke",f=>lookup.get(Number(f.id))?.iso3===selected?"#fff":"#0b132b").attr("stroke-width",f=>lookup.get(Number(f.id))?.iso3===selected?1.6:.4);
    placeRing();
  }
  // Pulso de dos ondas alrededor del país seleccionado.
  function pulse(){
    const d=byCode.get(selected);
    if(reduce||!d)return;
    const grow=t=>t.duration(1200).ease(d3.easeCubicOut).attr("r",34).attr("stroke-opacity",0);
    ring.interrupt("pulse").attr("stroke",colors[d.tier]).attr("r",4).attr("stroke-opacity",.95);
    const t1=ring.transition("pulse");grow(t1);
    const t2=t1.transition().duration(0).attr("r",4).attr("stroke-opacity",.8).transition();grow(t2);
  }
  // El número del panel sube desde 0 hasta el valor real.
  function countUp(sel,v,dec){
    if(reduce||!Number.isFinite(v))return;
    const i=d3.interpolateNumber(0,v);
    sel.text(fmt(0,dec)).transition().duration(900).ease(d3.easeCubicOut).tween("text",()=>t=>sel.text(fmt(i(t),dec)));
  }
  // Giro suave hacia un punto, por el camino más corto.
  function flyTo(target){
    const r=projection.rotate();
    const lon=target[0]+360*Math.round((r[0]-target[0])/360);
    const i=d3.interpolate(r,[lon,target[1],0]);
    const dist=d3.geoDistance([-r[0],-r[1]],[-target[0],-target[1]])*180/Math.PI;
    svg.interrupt("fly");
    return svg.transition("fly").duration(Math.min(2200,700+dist*11)).ease(d3.easeCubicInOut)
      .tween("rotate",()=>t=>{projection.rotate(i(t));redraw();});
  }
  // Los países se pintan por nivel, de T5 a T1.
  function sweep(){
    const order={T5:0,T4:1,T3:2,T2:3,T1:4};
    land.transition("sweep").duration(700)
      .delay(f=>{const t=lookup.get(Number(f.id))?.tier;return t?order[t]*260+(Number(f.id)%9)*35:0;})
      .attr("fill",tierFill);
  }
  // Giro lento de presentación: se detiene con la primera interacción.
  function stopAuto(){interacted=true;if(auto){auto.stop();auto=null;}}
  function startAuto(){
    if(interacted||reduce)return;
    let last=0;
    auto=d3.timer(elapsed=>{
      if(interacted||elapsed>22000){stopAuto();return;}
      const dt=elapsed-last;last=elapsed;
      if(!visible)return;
      const r=projection.rotate();
      projection.rotate([r[0]+dt*.005,r[1],0]);
      redraw();
    },1500);
  }
  function choose(code,recenter,opt={}){
    const d=byCode.get(code);selected=code;select.property("value",code);panelDetails(panel,d);
    const g=d?geometry.get(Number(d.iso_numeric)):null;
    selCentroid=g?d3.geoCentroid(g):null;
    let target=null;
    if(d&&recenter){
      if(g)target=[-selCentroid[0],-selCentroid[1],0];
      else panel.append("p").text("Sin geometría en este mapa; los indicadores sí están disponibles.");
    }
    if(d&&!opt.silent)countUp(panel.select(".metric"),d.gci,1);
    redraw();
    if(target){
      if(reduce||opt.instant){projection.rotate(target);redraw();}
      else flyTo(target).on("end",()=>{pulse();if(opt.intro)startAuto();});
    }else if(!opt.silent)pulse();
  }
  land.on("click",(event,f)=>{stopAuto();const d=lookup.get(Number(f.id));if(d)choose(d.iso3,false);else{selected=null;selCentroid=null;panelDetails(panel,null);redraw();}});
  svg.call(d3.drag().clickDistance(4).on("start",()=>{stopAuto();svg.interrupt("fly");svg.style("cursor","grabbing");}).on("drag",e=>{const r=projection.rotate();projection.rotate([r[0]+e.dx*.45,Math.max(-90,Math.min(90,r[1]-e.dy*.45)),0]);redraw();}).on("end",()=>svg.style("cursor","grab")));
  select.on("change",()=>{stopAuto();choose(select.property("value"),true);});
  reset.on("click",()=>{stopAuto();choose("ARG",true);});
  if(animate){
    // Entrada: el globo empieza de espaldas a Argentina y gira hasta ella al aparecer en pantalla.
    choose("ARG",false,{silent:true});
    projection.rotate([-86,18,0]);redraw();
    new IntersectionObserver(es=>{visible=es[0].isIntersecting;}).observe(svg.node());
    const io=new IntersectionObserver(es=>{
      if(!es[0].isIntersecting)return;
      io.disconnect();sweep();choose("ARG",true,{intro:true});
    },{threshold:.4});
    io.observe(svg.node());
  }else choose("ARG",true);
  root.append("p").attr("class","sub").text("Arrastrá el globo para rotarlo o seleccioná una economía en el menú. Fuente: ITU GCI 2024.");
}
function makePillars(root,data){
  root.selectAll("*").remove();
  root.append("h3").text("Anatomy of Cyber Defense");
  root.append("p").attr("class","sub").text("Comparación de perfiles nacionales en cinco dimensiones");
  legend(root);
  const controls=root.append("div").attr("class","controls");
  const r=filter(controls,"Región",[{value:"all",label:"Todas"},...Array.from(new Set(data.map(d=>d.region))).sort().map(x=>({value:x,label:x}))]);
  const t=filter(controls,"Nivel ITU",[{value:"all",label:"Todos"},...Object.keys(colors).map(x=>({value:x,label:x+" · "+tiers[x]}))]);
  const c=filter(controls,"Destacar país",[{value:"none",label:"Ninguno"}]);
  const count=root.append("p").attr("class","sub").attr("aria-live","polite");
  const w=900,h=385;
  const svg=root.append("svg").attr("viewBox","0 0 "+w+" "+h).style("width","100%").attr("role","img").attr("aria-label","Gráfico de coordenadas paralelas de los cinco pilares");
  const x=d3.scalePoint().domain(pillars.map(p=>p.key)).range([72,w-72]);
  const y=d3.scaleLinear().domain([0,20]).range([h-28,48]);
  const path=d3.line().defined(d=>Number.isFinite(d.value)).x(d=>x(d.key)).y(d=>y(d.value));
  const layer=svg.append("g");
  pillars.forEach(p=>{
    const axis=svg.append("g").attr("transform","translate("+x(p.key)+",0)").call(d3.axisLeft(y).tickValues([0,5,10,15,20]).tickSize(4));
    axis.selectAll("text").attr("fill","#a2aabb").attr("font-size",12);
    axis.selectAll("path,line").attr("stroke","#64748b");
    svg.append("text").attr("x",x(p.key)).attr("y",25).attr("text-anchor","middle").attr("fill","#e8edf5").attr("font-size",14).attr("font-weight",700).text(p.label);
  });
  const panel=root.append("div").attr("class","panel").attr("aria-live","polite");
  let selected="ARG";
  function update(){
    const rows=data.filter(d=>(r.property("value")==="all"||d.region===r.property("value"))&&(t.property("value")==="all"||d.tier===t.property("value")));
    if(!rows.some(d=>d.iso3===selected))selected="none";
    c.selectAll("option").data([{value:"none",label:"Ninguno"},...rows.slice().sort((a,b)=>a.country.localeCompare(b.country)).map(d=>({value:d.iso3,label:d.country}))]).join("option").attr("value",d=>d.value).text(d=>d.label);
    c.property("value",selected);
    count.text(rows.length+" de "+data.length+" economías visibles");
    const paths=layer.selectAll("path").data(rows,d=>d.iso3).join("path")
      .attr("d",d=>path(pillars.map(p=>({key:p.key,value:d[p.key]}))))
      .attr("fill","none").attr("stroke",d=>colors[d.tier]).style("cursor","pointer");
    function style(){paths.attr("stroke-width",d=>d.iso3===selected?4:1.2).attr("stroke-opacity",d=>selected==="none"?.32:d.iso3===selected?1:.13);paths.filter(d=>d.iso3===selected).raise();}
    function detail(){const d=rows.find(d=>d.iso3===selected);if(d)panelDetails(panel,d,true);else{panel.selectAll("*").remove();panel.append("p").text("Seleccioná un país o una línea para explorar sus cinco pilares.");}}
    style();detail();
    paths.on("mouseenter",function(e,d){d3.select(this).raise().attr("stroke-width",4).attr("stroke-opacity",1);panelDetails(panel,d,true);}).on("mouseleave",()=>{style();detail();}).on("click",(e,d)=>{selected=d.iso3;update();});
  }
  r.on("change",update);t.on("change",update);c.on("change",()=>{selected=c.property("value");update();});update();
  root.append("p").attr("class","sub").text("Usá los filtros o seleccioná una línea. Fuente: ITU Global Cybersecurity Index 2024.");
}
(async()=>{
  try{
    const data=await d3.csv("digital_defense_gap_2024.csv",d3.autoType);
    makePillars(d3.select("#pillars"),data);
    const world=await d3.json("world.json");
    makeGlobe(d3.select("#globe"),data,world);
  }catch(error){
    console.error(error);
    d3.selectAll(".loading").text("No se pudo cargar la visualización. Abrí el sitio a través de GitHub Pages o un servidor local.");
  }
})();
