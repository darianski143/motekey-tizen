# Install motekey on a Samsung TV

You need a Windows PC on the same network as the TV, and a free Samsung account. Samsung ties every self-made app to the TVs it was signed for, so you sign motekey for yours.

## 1. Install the Tizen tools

Install [Tizen Studio](https://developer.tizen.org/development/tizen-studio/download) in `C:\tizen-studio`. In its Package Manager, add **TV Extensions**, **TV Extension Tools** and **Samsung Certificate Extension**.

## 2. Turn on Developer Mode on the TV

1. Find your PC's address: run `ipconfig` and look for *IPv4 Address*.
2. On the TV, open **Apps** and enter **1 2 3 4 5**. If the remote has no digits, use its **123** button.
3. Turn Developer Mode **On**, enter the PC's address and choose **OK**.
4. Hold the power button until the TV restarts.

> **Do you use TizenBrew?** It may need `127.0.0.1` as the address here. Write down what is there now, so that you can put it back.

## 3. Connect to the TV

Find the TV's address under **Settings > Connection > Network > Network Status > IP Settings**. Then, with your own address:

```powershell
C:\tizen-studio\tools\sdb.exe connect 192.168.1.50
```

## 4. Make a certificate

Do this while the TV is connected, so that its id is filled in.

1. In Tizen Studio, open **Tools > Certificate Manager** and choose **+ > Samsung > TV**.
2. Name the profile `motekey`.
3. Create an author certificate and sign in to your Samsung account.
4. For the distributor certificate, keep **Public** and check that your TV's id (DUID) is listed.

Keep these certificates. An update signed with another one is refused.

## 5. Install

In the folder with this project:

```powershell
powershell -ExecutionPolicy Bypass -File install.ps1 -CertProfile motekey -Tv 192.168.1.50
```

motekey opens on the TV with a short tutorial. Then pick a button, choose an app, and press that button on your remote.

## If something does not work

| You see | What to do |
|---|---|
| The TV does not connect | Check the PC's address in Developer Mode. It must be changed when the PC gets a new one. A VPN or firewall can also block it. |
| Install error 1010 | The certificate does not list this TV. Repeat step 4 with the TV connected. |
| **Not installed**, under a button | Install that button's app from Apps. |
| The buttons stopped working | Open motekey once. This is needed after the TV was unplugged. |
| motekey is gone after a TV update | Repeat steps 2, 3 and 5. |

## Remove

Uninstall it like any other app. The buttons go back to what they did before.
