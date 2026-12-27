// Unlinked adapter draft. No entry point, provider activation, scan or action pattern.
// A future authorized host must supply its own fixture handles and a fresh lease.
// Use on a dedicated COM worker. Revalidate on the UI thread before accepting.
#define NOMINMAX
#include <windows.h>
#include <cwchar>
#include <UIAutomation.h>
#include <wrl/client.h>
#include "session.hpp"
namespace lab {
using Microsoft::WRL::ComPtr;
static bool belongs(HWND parent, HWND child,const Target& t){
    DWORD p=0,c=0;
    GetWindowThreadProcessId(parent,&p);GetWindowThreadProcessId(child,&c);
    FILETIME a{},b{},d{},e{};
    return t.ready() && p==GetCurrentProcessId() && p==c && p==t.pid &&
        GetProcessTimes(GetCurrentProcess(),&a,&b,&d,&e) &&
        ((static_cast<Number>(a.dwHighDateTime)<<32)|a.dwLowDateTime)==t.started &&
        reinterpret_cast<UINT_PTR>(parent)==t.window && reinterpret_cast<UINT_PTR>(child)==t.child &&
        GetParent(child)==parent && GetDlgCtrlID(child)==101 && IsWindowVisible(child) &&
        IsWindowEnabled(parent) && IsWindowEnabled(child) && !IsIconic(parent) && GetLastActivePopup(parent)==parent;
}
struct Lease {
    virtual bool current(const Target&) const noexcept = 0;
};
bool readFixture(IUIAutomation& client,const Lease& lease,const Target& t,Observation& out){
    out={};
    HWND parent=reinterpret_cast<HWND>(static_cast<UINT_PTR>(t.window));
    HWND child=reinterpret_cast<HWND>(static_cast<UINT_PTR>(t.child));
    auto active=[&](){return lease.current(t)&&belongs(parent,child,t);};
    ComPtr<IUIAutomationElement> el;
    if(!active()||client.ElementFromHandle(child,el.GetAddressOf())!=S_OK||!el)return false;
    BOOL secret=TRUE,offscreen=TRUE,enabled=FALSE;
    int pid=0;CONTROLTYPEID role=0;UIA_HWND handle{};
    if(!active()||el->get_CurrentIsPassword(&secret)!=S_OK||secret||
       !active()||el->get_CurrentProcessId(&pid)!=S_OK||static_cast<DWORD>(pid)!=t.pid||
       !active()||el->get_CurrentNativeWindowHandle(&handle)!=S_OK||handle!=child||
       !active()||el->get_CurrentControlType(&role)!=S_OK||role!=UIA_ButtonControlTypeId||
       !active()||el->get_CurrentIsOffscreen(&offscreen)!=S_OK||offscreen||
       !active()||el->get_CurrentIsEnabled(&enabled)!=S_OK||!enabled)return false;
    BSTR id=nullptr;
    if(!active())return false;
    HRESULT hr=el->get_CurrentAutomationId(&id);
    bool ok=hr==S_OK && id && SysStringLen(id)==3 && !std::wmemcmp(id,L"101",3);
    SysFreeString(id);
    if(!ok||!active())return false;
    // Control 101 is statically reserved for the inert Preview button in this fixture.
    out={t,101,true,true,false};
    return true;
}
}
