@echo off
rem Export the /fly worlds at low priority (film/export_world.py), then package them (film/fly_assets.py).
set B="C:\Program Files\Blender Foundation\Blender 5.3\blender.exe"
set D=%~dp0.
for %%A in (1 2 3) do start /low /wait /b "" %B% -b --python %D%\export_world.py -- %%A %D%\fly\act%%A > %D%\fly\export_act%%A.log 2>&1
python %D%\fly_assets.py
