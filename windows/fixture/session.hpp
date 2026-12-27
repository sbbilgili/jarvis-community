#pragma once
#include <cstdint>

namespace lab {
using Number = std::uint64_t;
// No titles or text content. Generation changes even if Windows recycles both handles.
struct Target {
    Number pid, started, window, generation, child, profile;
    bool visible, enabled, clear;
    bool ready() const {
        return pid && started && window && generation && child && profile &&
               child != window && visible && enabled && clear;
    }
    bool matches(const Target& t) const {
        return ready() && t.ready() && pid==t.pid && started==t.started &&
            window==t.window && generation==t.generation && child==t.child && profile==t.profile;
    }
};
struct Observation {
    Target source;
    unsigned automationId;
    bool button, preview, sensitive;
};
enum class State { off, waiting, shown };
class Session {
    State state_ = State::off;
    Target bound_{};
    Number sequence_=0, issued_=0;
    bool current(const Target& live,Number now) const {
        return bound_.matches(live) && now>=issued_ &&
               now-issued_ < (state_==State::waiting ? 1000u : 12000u);
    }
public:
    State state() const { return state_; }
    void stop() { state_=State::off; bound_={}; issued_=0; }
    Number request(const Target& t, Number now, bool indicator, bool stopAvailable) {
        stop();
        if (!indicator || !stopAvailable || !t.ready() || sequence_==UINT64_MAX) return 0;
        bound_=t; issued_=now; state_=State::waiting;
        return ++sequence_;
    }
    void poll(const Target& live,Number now,bool indicator,bool stopAvailable) {
        if (!indicator || !stopAvailable || !current(live,now)) stop();
    }
    bool accept(Number ticket,const Observation& o,const Target& live,Number now,
                bool indicator,bool stopAvailable) {
        if (!ticket || ticket!=sequence_ || state_!=State::waiting) return false;
        poll(live,now,indicator,stopAvailable);
        if (state_!=State::waiting || !bound_.matches(o.source) || o.automationId!=101 ||
            !o.button || !o.preview || o.sensitive) { stop(); return false; }
        state_=State::shown;
        return true;
    }
};
}
