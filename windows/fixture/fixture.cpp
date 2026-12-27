// Offline simulation. No Automation client, hooks, IPC, network or desktop enumeration.
#define UNICODE
#define _UNICODE
#define NOMINMAX
#include <windows.h>
#include "session.hpp"
namespace {
using namespace lab;
HWND panel{},report{},preview{},status{},cancel{};
Number started{},generation{},ticket{};
Session session;
Observation synthetic{};
bool timerReady=false;
Number handle(HWND h){return static_cast<Number>(reinterpret_cast<UINT_PTR>(h));}
Target live(){
    return {GetCurrentProcessId(),started,handle(report),generation,handle(preview),1,
        report && IsWindowVisible(report) && !IsIconic(report) && IsWindowVisible(preview),
        report && IsWindowEnabled(report) && IsWindowEnabled(preview),
        report && GetParent(preview)==report && GetDlgCtrlID(preview)==101 &&
            GetLastActivePopup(report)==report};
}
bool indicator(){return status && IsWindowVisible(status) && !IsIconic(panel);}
bool canStop(){return timerReady && cancel && IsWindowVisible(cancel) && IsWindowEnabled(cancel);}
void stop(){
    if(panel && ticket && ticket<UINTPTR_MAX)KillTimer(panel,static_cast<UINT_PTR>(ticket+1));
    session.stop();ticket=0;synthetic={};
    if(status)SetWindowText(status,L"Kapalı  |  Gerçek UI Automation devre dışı");
}
HWND control(HWND parent,LPCWSTR kind,LPCWSTR text,int id,int x,int y,int width){
    return CreateWindow(kind,text,WS_CHILD|WS_VISIBLE|WS_TABSTOP,x,y,width,36,parent,
        reinterpret_cast<HMENU>(static_cast<INT_PTR>(id)),GetModuleHandle(nullptr),nullptr);
}
LRESULT CALLBACK targetProc(HWND h,UINT msg,WPARAM w,LPARAM l){
    if(msg==WM_DESTROY && h==report){stop();report=nullptr;preview=nullptr;}
    if(msg==WM_SIZE && w==SIZE_MINIMIZED)stop();
    return DefWindowProc(h,msg,w,l);
}
void reopen(){
    stop();
    if(report)DestroyWindow(report);
    ++generation;
    RECT pos{};GetWindowRect(panel,&pos);
    report=CreateWindow(L"JarvisOwnedFixture",L"Rapor",WS_OVERLAPPED|WS_CAPTION|WS_SYSMENU|WS_MINIMIZEBOX,
        pos.left,pos.bottom+8,390,150,panel,nullptr,GetModuleHandle(nullptr),nullptr);
    if(!report)return;
    preview=control(report,L"BUTTON",L"Önizle",101,18,22,150); // inert
    ShowWindow(report,SW_SHOWNOACTIVATE);
}
void request(){
    stop();
    auto t=live();
    if(!t.ready() || !indicator() || !canStop())return;
    if(!SetWindowText(status,L"PROVA AÇIK  |  Rapor / Önizle  |  Esc ile durdur"))return;
    UpdateWindow(status);
    ticket=session.request(t,GetTickCount64(),indicator(),canStop());
    synthetic={t,101,true,true,false};
    if(!ticket || ticket>=UINTPTR_MAX || !SetTimer(panel,static_cast<UINT_PTR>(ticket+1),600,nullptr))stop();
}
LRESULT CALLBACK panelProc(HWND h,UINT msg,WPARAM w,LPARAM l){
    switch(msg){
    case WM_COMMAND:
        if(LOWORD(w)==1)request();
        if(LOWORD(w)==2)stop();
        if(LOWORD(w)==3)reopen();
        return 0;
    case WM_TIMER:
        if(session.state()==State::off)return 0;
        session.poll(live(),GetTickCount64(),indicator(),canStop());
        if(session.state()==State::off){stop();return 0;}
        if(ticket && w==ticket+1 && session.state()==State::waiting){
            KillTimer(h,w);
            if(!session.accept(ticket,synthetic,live(),GetTickCount64(),indicator(),canStop()) ||
               !SetWindowText(status,L"Prova doğrulandı  |  Rapor / Önizle  |  Gerçek erişim yok"))stop();
            synthetic={};ticket=0;
        }
        return 0;
    case WM_SIZE: if(w==SIZE_MINIMIZED)stop();break;
    case WM_ACTIVATEAPP: if(!w)stop();break;
    case WM_DESTROY: stop();PostQuitMessage(0);return 0;
    }
    return DefWindowProc(h,msg,w,l);
}
}
int WINAPI wWinMain(HINSTANCE instance,HINSTANCE,PWSTR,int){
    FILETIME a{},b{},c{},d{};
    if(!GetProcessTimes(GetCurrentProcess(),&a,&b,&c,&d))return 1;
    started=(static_cast<Number>(a.dwHighDateTime)<<32)|a.dwLowDateTime;
    WNDCLASS wc{};wc.hInstance=instance;wc.hCursor=LoadCursor(nullptr,IDC_ARROW);
    wc.hbrBackground=GetSysColorBrush(COLOR_WINDOW);
    wc.lpfnWndProc=targetProc;wc.lpszClassName=L"JarvisOwnedFixture";
    if(!RegisterClass(&wc))return 1;
    wc.lpfnWndProc=panelProc;wc.lpszClassName=L"JarvisLab";
    if(!RegisterClass(&wc))return 1;
    panel=CreateWindow(wc.lpszClassName,L"Jarvis • Yalıtılmış prova",WS_CAPTION|WS_SYSMENU|WS_MINIMIZEBOX,
        60,60,550,175,nullptr,nullptr,instance,nullptr);
    if(!panel)return 1;
    status=control(panel,L"STATIC",L"",10,16,12,495);
    cancel=control(panel,L"BUTTON",L"Durdur (Esc)",2,184,62,150);
    if(!status||!cancel||!control(panel,L"BUTTON",L"Bir kez prova",1,16,62,150)||
       !control(panel,L"BUTTON",L"Yeniden aç",3,352,62,150))return 1;
    timerReady=SetTimer(panel,1,80,nullptr)!=0;
    if(!timerReady)return 1;
    ShowWindow(panel,SW_SHOW);reopen();
    MSG m{};
    while(GetMessage(&m,nullptr,0,0)>0){
        if(m.message==WM_KEYDOWN && m.wParam==VK_ESCAPE){stop();continue;}
        TranslateMessage(&m);DispatchMessage(&m);
    }
    return 0;
}
