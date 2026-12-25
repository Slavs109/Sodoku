package com.example.sudoku;

import android.bluetooth.*;
import java.io.*;
import java.util.UUID;

// Secure RFCOMM only. No scanning, advertising or device address persistence.
final class PairedLink implements LanSession.Link {
  private static final UUID SERVICE=UUID.fromString("5ab550f3-5671-4816-ba92-9611517bc001");
  private final BluetoothAdapter adapter;
  private final BluetoothDevice remote;
  private BluetoothServerSocket listener;
  private BluetoothSocket peer;
  private boolean closed;

  PairedLink(BluetoothAdapter adapter,BluetoothDevice remote){
    this.adapter=adapter;
    this.remote=remote;
  }

  public void connect() throws IOException {
    try {openSocket();}catch(SecurityException denied){throw new IOException("Bluetooth access denied",denied);}
  }
  private void openSocket() throws IOException, SecurityException {
    synchronized(this){
      if(closed)throw new IOException("Disconnected");
      if(remote==null)listener=adapter.listenUsingRfcommWithServiceRecord("Puzzle Arcade",SERVICE);
      else peer=remote.createRfcommSocketToServiceRecord(SERVICE);
    }
    if(remote!=null){peer.connect();return;}
    BluetoothSocket accepted=listener.accept(120000);
    synchronized(this){
      if(closed){accepted.close();throw new IOException("Disconnected");}
      peer=accepted;
      listener.close();
      if(peer.getRemoteDevice().getBondState()!=BluetoothDevice.BOND_BONDED)throw new IOException("Pair devices first");
    }
  }
  public InputStream input() throws IOException{return peer.getInputStream();}
  public OutputStream output() throws IOException{return peer.getOutputStream();}
  public synchronized void close() throws IOException{
    closed=true;
    try{if(listener!=null)listener.close();}finally{if(peer!=null)peer.close();}
  }
}
