// مثال صغير: أباجورة من ثلاثة أسطح (غطاء، عمود، قاعدة)
// A tiny SAQL example: a table lamp made of three patches.
#include "engine/saql.hpp"
using saql::V;

void product(saql::Scene& s){
  // الغطاء: شريط مخروطي يرتفع قليلًا عند الفتح (travel)
  s.patch("shade",64,16,0xE8D9B5,.6,0,V{0,0,0},V{0,.35,0},V{1,0,0},0,[](double u,double v){
    double a=u*saql::tau, r=.55+.35*v;
    return V{r*cos(a),.95-.7*v,-r*sin(a)};
  });
  // العمود المعدني
  s.patch("stem",24,4,0xC9A24B,.25,.8,V{0,0,0},V{0,0,0},V{1,0,0},0,[](double u,double v){
    double a=u*saql::tau;
    return V{.04*cos(a),.25-.5*v,-.04*sin(a)};
  });
  // القاعدة الخشبية
  s.patch("base",64,16,0x7A4A2A,.35,.1,V{0,0,0},V{0,0,0},V{1,0,0},0,[](double u,double v){
    double a=u*saql::tau, r=.3+.1*sin(v*3.14159265);
    return V{r*cos(a),-.25-.6*v,-r*sin(a)};
  });
}
