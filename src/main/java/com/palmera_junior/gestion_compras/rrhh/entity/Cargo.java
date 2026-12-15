package com.palmera_junior.gestion_compras.rrhh.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.AttributeOverride;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.Table;
import java.util.LinkedHashSet;
import java.util.Set;
import lombok.Getter;
import lombok.Setter;

@Entity
@Getter
@Setter
@Table(name = "cargo", schema = "rrhh")
@AttributeOverride(name = "id", column = @Column(name = "id_cargo"))
public class Cargo extends CatalogoRrhh {

    @JsonIgnore
    @ManyToMany
    @JoinTable(name = "area_cargo", schema = "rrhh",
            joinColumns = @JoinColumn(name = "id_cargo"),
            inverseJoinColumns = @JoinColumn(name = "id_area"))
    private Set<Area> areas = new LinkedHashSet<>();

}
