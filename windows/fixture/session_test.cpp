#include "session.hpp"
#include <cassert>
#include <cstdio>
using namespace lab;
int main(){
    const Target good{42,999,20,1,21,7,true,true,true};
    const Observation ok{good,101,true,true,false};
    Session s;
    auto start=[&](){return s.request(good,100,true,true);};
    auto finish=[&](Number ticket){return s.accept(ticket,ok,good,150,true,true);};
    assert(!finish(0));
    assert(!s.request(good,100,false,true));
    assert(!s.request(good,100,true,false));
    auto t=start();
    assert(s.state()==State::waiting && finish(t) && !finish(t));
    assert(s.state()==State::shown);
    s.poll(good,12100,true,true);assert(s.state()==State::off);
    for (int k=0;k<9;k++){
        Target bad=good;
        switch(k){
            case 0: ++bad.pid;break;case 1: ++bad.started;break;case 2: ++bad.window;break;
            case 3: ++bad.generation;break;case 4: ++bad.child;break;case 5: ++bad.profile;break;
            case 6: bad.visible=false;break;case 7: bad.enabled=false;break;case 8: bad.clear=false;
        }
        t=start();assert(!s.accept(t,ok,bad,120,true,true));assert(!finish(t));
        auto wrong=ok;wrong.source=bad;t=start();assert(!s.accept(t,wrong,good,120,true,true));
        t=start();assert(finish(t));s.poll(bad,151,true,true);assert(s.state()==State::off);
    }
    for(int k=0;k<4;k++){
        auto wrong=ok;
        if(k==0)wrong.automationId=102;
        if(k==1)wrong.button=false;
        if(k==2)wrong.preview=false;
        if(k==3)wrong.sensitive=true;
        t=start();assert(!s.accept(t,wrong,good,101,true,true));assert(!finish(t));
    }
    t=start();s.stop();s.stop();assert(!finish(t));
    t=start();auto newer=start();assert(!finish(t)&&finish(newer));
    s.poll(good,190,false,true);assert(s.state()==State::off);
    t=start();assert(!s.accept(t,ok,good,1100,true,true));
    t=start();assert(!s.accept(t,ok,good,99,true,true));
    t=start();assert(!s.accept(t,ok,good,120,true,false));
    t=start();assert(!s.accept(t,ok,good,120,false,true));
    puts("PASS native session: identity x9 before/after, reused handles, role, ID, intent, sensitive, indicator, stop, expiry, replay");
}
