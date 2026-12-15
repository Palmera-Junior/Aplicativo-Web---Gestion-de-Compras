package com.palmera_junior.gestion_compras.rrhh.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.AttributeOverride;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.Table;
import java.util.LinkedHashSet;
import java.util.Set;

@Entity
@Table(name = "area", schema = "rrhh")
@AttributeOverride(name = "id", column = @Column(name = "id_area"))
public class Area extends CatalogoRrhh {

    @JsonIgnore
    @ManyToMany(mappedBy = "areas")
    private Set<Cargo> cargos = new LinkedHashSet<>();
}
