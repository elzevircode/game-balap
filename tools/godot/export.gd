# Run from the repository as documented in README. Godot normalises the
# Sketchfab/Khronos model and combines the parts into finish-specific meshes.
extends SceneTree

var batches = {}
var output: String

func _initialize():
    var args=OS.get_cmdline_user_args()
    var doc=GLTFDocument.new()
    var state=GLTFState.new()
    if args.size()!=2 or doc.append_from_file(args[0],state)!=OK:
        quit(1)
        return
    output=args[1]
    var car=doc.generate_scene(state)
    get_root().add_child(car)
    export_car.call_deferred(car)

func collect(n):
    if n is MeshInstance3D and not str(n.name).begins_with("Interior") and n.name!="License Plate":
        var world=Transform3D(Basis(Vector3.UP,PI),Vector3(0,0,.25))*n.global_transform
        for i in n.mesh.get_surface_count():
            var key=n.mesh.surface_get_material(i).resource_name
            var part="Trim"
            if key=="Paint 1 Carmine": part="Paint"
            elif key=="Glass": part="Glass"
            elif key=="Brakelight" or key=="Signallight": part="Tail"
            elif key=="Headlight": part="Beam"
            elif key=="Rim1" or key=="Rim2" or key=="Disc": part="Rim"
            elif key.begins_with("Tire"): part="Tyre"
            elif key=="Brake": part="Caliper"
            if part=="Rim" or part=="Tyre": part=str(n.get_parent().name)+"_"+part
            if not batches.has(part):
                var surface=SurfaceTool.new()
                surface.begin(Mesh.PRIMITIVE_TRIANGLES)
                batches[part]=surface
            var st=batches[part]
            var a=n.mesh.surface_get_arrays(i)
            var normal_matrix=world.basis.inverse().transposed()
            for j in a[Mesh.ARRAY_INDEX]:
                st.set_normal((normal_matrix*a[Mesh.ARRAY_NORMAL][j]).normalized())
                st.add_vertex(world*a[Mesh.ARRAY_VERTEX][j])
    for child in n.get_children(): collect(child)

func export_car(car):
    collect(car)
    var root=Node3D.new()
    root.name="Velocity"
    for key in batches:
        var st=batches[key]
        st.index()
        st.optimize_indices_for_cache()
        var part=MeshInstance3D.new()
        part.name=key
        part.mesh=st.commit()
        root.add_child(part)
        part.owner=root
    var doc=GLTFDocument.new()
    var state=GLTFState.new()
    var status=doc.append_from_scene(root,state)
    if status==OK: status=doc.write_to_filesystem(state,output)
    print("Batches ",batches.keys()," • ",status)
    root.free()
    quit(status)
