package com.example.sudoku;

import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.*;
import java.util.concurrent.*;

final class LanSession {
  static final int PORT = 38852, LIMIT = 512;
  private final ConcurrentLinkedQueue<String> events = new ConcurrentLinkedQueue<>();
  private final ExecutorService workers = Executors.newCachedThreadPool();
  private final ExecutorService sendWorker = Executors.newSingleThreadExecutor();
  private ServerSocket server;
  private Closeable socket;
  private BufferedWriter out;
  private int generation;
  private boolean connected;
  private static boolean privateAddress(InetAddress a) {
    if (!(a instanceof Inet4Address)) return false;
    byte[] b=a.getAddress(); int x=b[0]&255,y=b[1]&255;
    return a.isLoopbackAddress()||x==10||x==192&&y==168||x==172&&y>=16&&y<=31||x==169&&y==254;
  }
  static InetAddress literal(String addr) throws IOException {
    if(addr==null||!addr.matches("[0-9]{1,3}(\\.[0-9]{1,3}){3}"))throw new IOException("Use a local IPv4 address.");
    String[] parts=addr.split("\\.");byte[] octets=new byte[4];
    for(int i=0;i<4;i++){int n=Integer.parseInt(parts[i]);if(n>255)throw new IOException("Invalid address.");octets[i]=(byte)n;}
    InetAddress a=InetAddress.getByAddress(octets);
    if(!privateAddress(a))throw new IOException("Only private Wi-Fi/LAN addresses are supported.");
    return a;
  }
  static String localAddress() {
    try { for(Enumeration<NetworkInterface> e=NetworkInterface.getNetworkInterfaces();e.hasMoreElements();) {
      NetworkInterface n=e.nextElement();
      if(!n.isUp()||n.isLoopback())continue;
      for(Enumeration<InetAddress> a=n.getInetAddresses();a.hasMoreElements();) {
        InetAddress i=a.nextElement();if(privateAddress(i)&&!i.isLoopbackAddress())return i.getHostAddress();
      }
    }}catch(SocketException ignored){}
    return "";
  }
  private static String line(BufferedReader r) throws IOException {
    StringBuilder s=new StringBuilder();int c;
    while((c=r.read())!=-1){if(c=='\n')return s.toString();if(c!='\r')s.append((char)c);if(s.length()>LIMIT)throw new IOException("Message too large.");}
    if(s.length()>0)throw new EOFException("Incomplete message.");return null;
  }
  private synchronized void emit(int g,String event){if(g==generation){if(events.size()>=64){closeInternal();events.clear();events.add("ERROR:Too many messages.");}else events.add(event);}}
  private synchronized boolean current(int g){return g==generation;}
  private synchronized void closeInternal(){connected=false;out=null;try{if(socket!=null)socket.close();}catch(IOException ignored){}try{if(server!=null)server.close();}catch(IOException ignored){}server=null;socket=null;}
  synchronized void stop(){generation++;closeInternal();events.clear();}
  synchronized void destroy(){stop();workers.shutdownNow();sendWorker.shutdownNow();}
  String poll(){String s=events.poll();return s==null?"":s;}
  synchronized String host(String address){
    stop();int g=generation;String code=String.format(Locale.US,"%06d",new SecureRandom().nextInt(1000000));
    workers.execute(()->{
      try {
        InetAddress a=literal(address);ServerSocket serverLocal=new ServerSocket();
        synchronized(this){if(!current(g)){serverLocal.close();return;}server=serverLocal;}
        serverLocal.bind(new InetSocketAddress(a,PORT));serverLocal.setSoTimeout(120000);emit(g,"WAIT:"+code);
        Socket peer=serverLocal.accept();
        synchronized(this){if(!current(g)){peer.close();return;}socket=peer;}
        if(!privateAddress(peer.getInetAddress()))throw new IOException("Non-local peer.");
        communicate(g,peer,code,true);
      }catch(Exception ex){fail(g,ex);}
    });
    return code;
  }
  synchronized void join(String address,String code){
    stop();int g=generation;
    if(code==null||!code.matches("[0-9]{6}")){emit(g,"ERROR:Enter a six-digit code.");return;}
    workers.execute(()->{try{
      InetAddress a=literal(address);Socket peer=new Socket();
      synchronized(this){if(!current(g)){peer.close();return;}socket=peer;}
      peer.connect(new InetSocketAddress(a,PORT),8000);communicate(g,peer,code,false);
    }catch(Exception ex){fail(g,ex);}});
  }
  private void communicate(int g,Socket peer,String code,boolean host) throws IOException {
    peer.setSoTimeout(10000);peer.setTcpNoDelay(true);
    exchange(g,peer.getInputStream(),peer.getOutputStream(),code,host,peer);
  }
  interface Link extends Closeable {
    void connect() throws IOException;
    InputStream input() throws IOException;
    OutputStream output() throws IOException;
  }
  synchronized void pair(Link link,String pin){
    stop();
    int g=generation;
    boolean host=pin==null;
    String code=host?String.format(Locale.US,"%06d",new SecureRandom().nextInt(1000000)):pin;
    socket=link;
    if(!code.matches("[0-9]{6}")){fail(g,new IOException("Enter a six-digit code."));return;}
    workers.execute(()->{
      try{
        if(host)emit(g,"WAIT:"+code);
        link.connect();
        exchange(g,link.input(),link.output(),code,host,null);
      }catch(Exception e){fail(g,e);}
    });
  }
  private void exchange(int g,InputStream input,OutputStream output,String code,boolean host,Socket peer)throws IOException{
    try(BufferedReader reader=new BufferedReader(new InputStreamReader(input,StandardCharsets.UTF_8));BufferedWriter writer=new BufferedWriter(new OutputStreamWriter(output,StandardCharsets.UTF_8))) {
      if(host){if(!("PAIR "+code).equals(line(reader)))throw new IOException("Pairing code mismatch.");writer.write("READY\n");writer.flush();}
      else{writer.write("PAIR "+code+"\n");writer.flush();if(!"READY".equals(line(reader)))throw new IOException("Pairing rejected.");}
      if(peer!=null)peer.setSoTimeout(0);
      synchronized(this){if(!current(g))return;out=writer;connected=true;}
      emit(g,"READY");
      String message;while(current(g)&&(message=line(reader))!=null){if(!message.startsWith("{")||!message.endsWith("}"))throw new IOException("Invalid message.");emit(g,"MOVE:"+message);}
      if(current(g))emit(g,"CLOSED");
    }finally{synchronized(this){if(current(g))closeInternal();}}
  }
  synchronized boolean send(String json) {
    if(!connected||json==null||json.length()>LIMIT||json.indexOf('\n')>=0||json.indexOf('\r')>=0||!json.startsWith("{")||!json.endsWith("}"))return false;
    int g=generation;BufferedWriter writer=out;
    sendWorker.execute(()->{try{synchronized(writer){if(current(g)){writer.write(json);writer.write('\n');writer.flush();}}}catch(IOException e){fail(g,e);}});
    return true;
  }
  private synchronized void fail(int g,Exception e){if(current(g)){closeInternal();emit(g,"ERROR:"+(e instanceof SocketTimeoutException?"Connection timed out.":e.getMessage()==null?"Connection failed.":e.getMessage()));}}
}
