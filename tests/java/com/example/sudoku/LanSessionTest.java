package com.example.sudoku;
public final class LanSessionTest {
 static String waitFor(LanSession s,String prefix)throws Exception{long end=System.nanoTime()+10_000_000_000L;while(System.nanoTime()<end){String e=s.poll();if(e.startsWith(prefix))return e;if(e.startsWith("ERROR:")&&!prefix.startsWith("ERROR"))throw new AssertionError(e);Thread.sleep(25);}throw new AssertionError("Timeout for "+prefix);}
 public static void main(String[] args)throws Exception{
  for(String addr:new String[]{"8.8.8.8","example.com","192.168.300.1","fe80::1"}){try{LanSession.literal(addr);throw new AssertionError("Accepted public/invalid "+addr);}catch(java.io.IOException expected){}}
  LanSession h=new LanSession(),g=new LanSession();
  try{
   String code=h.host("127.0.0.1");waitFor(h,"WAIT:");
   g.join("127.0.0.1",code);waitFor(h,"READY");waitFor(g,"READY");
   String move="{\"type\":\"move\",\"seq\":1}";
   if(!h.send(move)||!waitFor(g,"MOVE:").equals("MOVE:"+move))throw new AssertionError("Missing host move");
   if(!g.send(move)||!waitFor(h,"MOVE:").equals("MOVE:"+move))throw new AssertionError("Missing guest move");
   if(h.send("not json")||h.send("{"+"x".repeat(600)+"}"))throw new AssertionError("Accepted unbounded invalid message");
   g.stop();waitFor(h,"CLOSED");
   String code2=h.host("127.0.0.1");waitFor(h,"WAIT:");g.join("127.0.0.1",code2.equals("000000")?"000001":"000000");waitFor(h,"ERROR:");
   System.out.println("LAN loopback, handshake, both directions, limits, disconnect and wrong code passed");
  }finally{h.destroy();g.destroy();}
 }
}
