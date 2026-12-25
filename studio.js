// Dunkles Fotostudio nur für Licht und Spiegelungen: ein Shader berechnet Softboxen analytisch, sichtbar ist es nie.
import * as THREE from 'three';
export function studioEnvironment(renderer,size=512){
  const mat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 d;
  float soft(float a,float b,float x){return smoothstep(a,b,x);}
  // Rechteck auf der Ebene n·p=h, Mitte c, halbe Kanten s, weicher Rand w
  float box(vec3 r,vec3 n,float h,vec3 u,vec3 v,vec2 c,vec2 s,vec2 w){float k=dot(r,n);if(k<=.001)return 0.;vec3 p=r*(h/k);vec2 q=abs(vec2(dot(p,u),dot(p,v))-c);return soft(s.x+w.x,s.x-w.x,q.x)*soft(s.y+w.y,s.y-w.y,q.y);}
  void main(){vec3 r=normalize(d);vec3 X=vec3(1,0,0),Y=vec3(0,1,0),Z=vec3(0,0,1);
    float up=r.y; vec3 c=mix(vec3(.045,.047,.050),vec3(.085,.087,.092),soft(-.05,.9,up));           // dunkle Studiowände
    c=mix(c,vec3(.050,.051,.053)+.10*soft(-.10,-.9,up),soft(.012,-.012,up));                          // Boden, unter dem Licht heller
    c+=vec3(.17,.174,.182)*soft(.34,.0,abs(up-.06))*soft(-.02,.03,up);                                // Lichtabfall an der Wand
    c+=vec3(1.,.985,.96)*9.5*box(r,Y,3.9,X,Z,vec2(0.,0.),vec2(3.3,.86),vec2(.9,.62));                  // grosse weiche Deckenbox laengs
    c+=vec3(.94,.97,1.)*6.2*box(r,Z,5.1,X,Y,vec2(0.,2.15),vec2(3.9,.30),vec2(.9,.22));                  // schmales Lichtband links
    c+=vec3(.94,.97,1.)*6.2*box(r,-Z,5.1,X,Y,vec2(0.,2.15),vec2(3.9,.30),vec2(.9,.22));                 // schmales Lichtband rechts
    c+=vec3(.95,.98,1.)*3.6*box(r,-X,6.6,Z,Y,vec2(0.,2.3),vec2(1.9,.42),vec2(.5,.3));                  // vorn
    c+=vec3(1.,.97,.93)*3.6*box(r,X,6.6,Z,Y,vec2(0.,2.3),vec2(1.9,.42),vec2(.5,.3));                   // hinten
    gl_FragColor=vec4(c,1.);}`});
  const scene=new THREE.Scene();scene.add(new THREE.Mesh(new THREE.SphereGeometry(10,64,32),mat));
  const g=new THREE.PMREMGenerator(renderer),t=g.fromScene(scene,0,.1,100,{size});g.dispose();return t.texture;
}
